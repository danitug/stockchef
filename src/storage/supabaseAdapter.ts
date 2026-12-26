import { AppModuleKey, LojaDatabase } from '../types';
import {
  isSupabaseConfigured,
  supabase,
  supabaseLojaKey,
} from '../lib/supabaseClient';
import {
  createInitialLojaDatabase,
  normalizeModuleState,
  normalizeToLojaDatabase,
} from './normalize';
import {
  LoadModuleResult,
  LoadModulesResult,
  MODULE_KEYS,
  ModuleVersions,
  SaveModuleResult,
  StorageAdapter,
} from './types';

const FALLBACK_LS_KEY = 'mcd_stockchef_cloud_fallback';
const TABLE_NAME = 'loja_databases';

interface DbRow {
  id: string;
  payload: unknown;
  updated_at: string;
  loja_nome?: string | null;
}

function getRowId(lojaKey: string, moduleKey: AppModuleKey): string {
  return `${lojaKey}:${moduleKey}`;
}

function emptyVersions(): ModuleVersions {
  return {
    stockchef: null,
    lv: null,
    formacoes: null,
    planta: null,
    operacoes: null,
  };
}

function buildDbFromRows(rows: DbRow[], lojaKey: string): LoadModulesResult {
  const rowByModule = new Map<AppModuleKey, DbRow>();
  for (const row of rows) {
    for (const key of MODULE_KEYS) {
      if (row.id === getRowId(lojaKey, key)) {
        rowByModule.set(key, row);
        break;
      }
    }
  }

  const defaults = createInitialLojaDatabase();
  const versions = emptyVersions();
  let latestUpdatedAt = '';
  let lojaNome = '';

  const stockchefRow = rowByModule.get('stockchef');
  const lvRow = rowByModule.get('lv');
  const formacoesRow = rowByModule.get('formacoes');
  const plantaRow = rowByModule.get('planta');
  const operacoesRow = rowByModule.get('operacoes');

  const stockchef = stockchefRow
    ? normalizeModuleState('stockchef', stockchefRow.payload)
    : defaults.modules.stockchef;
  const lv = lvRow
    ? normalizeModuleState('lv', lvRow.payload)
    : defaults.modules.lv;
  const formacoes = formacoesRow
    ? normalizeModuleState('formacoes', formacoesRow.payload)
    : defaults.modules.formacoes;
  const planta = plantaRow
    ? normalizeModuleState('planta', plantaRow.payload)
    : defaults.modules.planta;
  const operacoes = operacoesRow
    ? normalizeModuleState('operacoes', operacoesRow.payload)
    : defaults.modules.operacoes;

  for (const key of MODULE_KEYS) {
    const r = rowByModule.get(key);
    if (r) {
      versions[key] = r.updated_at;
      if (r.updated_at > latestUpdatedAt) latestUpdatedAt = r.updated_at;
      if (!lojaNome && r.loja_nome?.trim()) lojaNome = r.loja_nome.trim();
    }
  }

  const activeProfile =
    stockchef.profiles.find((p) => p.id === stockchef.activeProfileId) ||
    stockchef.profiles[0];

  return {
    db: {
      schemaVersion: 1,
      updatedAt: latestUpdatedAt || defaults.updatedAt,
      lojaNome: activeProfile?.nome || lojaNome || defaults.lojaNome,
      modules: {
        stockchef,
        lv,
        formacoes,
        planta,
        operacoes,
      },
    },
    versions,
  };
}

function readLocalFallback(): LojaDatabase | null {
  try {
    const raw = localStorage.getItem(FALLBACK_LS_KEY);
    if (!raw) return null;
    return normalizeToLojaDatabase(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeLocalFallback(db: LojaDatabase): void {
  localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(db));
}

export function createSupabaseAdapter(): StorageAdapter {
  const client = supabase;
  const lojaKey = supabaseLojaKey;
  const isCloud = Boolean(isSupabaseConfigured && client);

  return {
    mode: 'supabase',
    label: isCloud ? 'Supabase Cloud' : 'Local (sem .env)',
    isCloud,
    lojaKey,

    async loadAll(): Promise<LoadModulesResult | null> {
      if (!client) {
        const local = readLocalFallback();
        if (!local) return null;
        return {
          db: local,
          versions: {
            stockchef: local.updatedAt,
            lv: local.updatedAt,
            formacoes: local.updatedAt,
            planta: local.updatedAt,
            operacoes: local.updatedAt,
          },
        };
      }

      const moduleIds = MODULE_KEYS.map((k) => getRowId(lojaKey, k));
      const { data: moduleRows, error: moduleErr } = await client
        .from(TABLE_NAME)
        .select('id, payload, updated_at, loja_nome')
        .in('id', moduleIds);

      if (moduleErr) {
        throw new Error(`Supabase load error: ${moduleErr.message}`);
      }

      if (moduleRows && moduleRows.length > 0) {
        return buildDbFromRows(moduleRows as DbRow[], lojaKey);
      }

      // Transparent migration from legacy single-row `${lojaKey}`
      const { data: legacyRow, error: legacyErr } = await client
        .from(TABLE_NAME)
        .select('payload, updated_at, loja_nome')
        .eq('id', lojaKey)
        .maybeSingle();

      if (legacyErr) {
        throw new Error(`Supabase legacy load error: ${legacyErr.message}`);
      }
      if (!legacyRow?.payload) {
        return null;
      }

      const normalized = normalizeToLojaDatabase(legacyRow.payload);
      if (!normalized) {
        return null;
      }

      const nowIso = new Date().toISOString();
      const splitRows = MODULE_KEYS.map((key) => ({
        id: getRowId(lojaKey, key),
        schema_version: 1,
        loja_nome: normalized.lojaNome,
        payload: normalized.modules[key],
        updated_at: nowIso,
      }));

      // Insert split rows only if absent (keep legacy row untouched as safety net)
      const { error: splitErr } = await client
        .from(TABLE_NAME)
        .upsert(splitRows, { onConflict: 'id', ignoreDuplicates: true });

      if (splitErr) {
        throw new Error(`Supabase migration error: ${splitErr.message}`);
      }

      // Re-select to obtain authoritative Postgres updated_at timestamps
      const { data: freshRows, error: freshErr } = await client
        .from(TABLE_NAME)
        .select('id, payload, updated_at, loja_nome')
        .in('id', moduleIds);

      if (freshErr) {
        throw new Error(`Supabase reload error: ${freshErr.message}`);
      }

      if (freshRows && freshRows.length > 0) {
        return buildDbFromRows(freshRows as DbRow[], lojaKey);
      }

      return {
        db: normalized,
        versions: emptyVersions(),
      };
    },

    async loadModule<K extends AppModuleKey>(
      moduleKey: K
    ): Promise<LoadModuleResult<K> | null> {
      if (!client) {
        const local = readLocalFallback();
        if (!local) return null;
        return {
          data: local.modules[moduleKey],
          updatedAt: local.updatedAt,
          lojaNome: local.lojaNome,
        };
      }

      const rowId = getRowId(lojaKey, moduleKey);
      const { data, error } = await client
        .from(TABLE_NAME)
        .select('payload, updated_at, loja_nome')
        .eq('id', rowId)
        .maybeSingle();

      if (error) {
        throw new Error(`Supabase module load error: ${error.message}`);
      }
      if (!data?.payload) {
        return null;
      }

      return {
        data: normalizeModuleState(moduleKey, data.payload),
        updatedAt: data.updated_at,
        lojaNome: data.loja_nome ?? undefined,
      };
    },

    async saveModule<K extends AppModuleKey>(
      moduleKey: K,
      payload: LojaDatabase['modules'][K],
      lojaNome: string,
      expectedUpdatedAt: string | null
    ): Promise<SaveModuleResult> {
      const nowIso = new Date().toISOString();

      if (!client) {
        const current = readLocalFallback() || createInitialLojaDatabase();
        const nextDb: LojaDatabase = {
          ...current,
          updatedAt: nowIso,
          lojaNome: lojaNome || current.lojaNome,
          modules: {
            ...current.modules,
            [moduleKey]: payload,
          },
        };
        writeLocalFallback(nextDb);
        return { status: 'saved', updatedAt: nowIso };
      }

      const rowId = getRowId(lojaKey, moduleKey);

      if (expectedUpdatedAt !== null) {
        const { data, error } = await client
          .from(TABLE_NAME)
          .update({
            schema_version: 1,
            loja_nome: lojaNome,
            payload,
            updated_at: nowIso,
          })
          .eq('id', rowId)
          .eq('updated_at', expectedUpdatedAt)
          .select('updated_at')
          .maybeSingle();

        if (error) {
          throw new Error(`Supabase save error: ${error.message}`);
        }
        if (!data) {
          return { status: 'conflict' };
        }
        return { status: 'saved', updatedAt: data.updated_at };
      }

      const { data, error } = await client
        .from(TABLE_NAME)
        .insert({
          id: rowId,
          schema_version: 1,
          loja_nome: lojaNome,
          payload,
          updated_at: nowIso,
        })
        .select('updated_at')
        .single();

      if (error) {
        if (error.code === '23505') {
          return { status: 'conflict' };
        }
        throw new Error(`Supabase insert error: ${error.message}`);
      }

      return { status: 'saved', updatedAt: data.updated_at };
    },
  };
}
