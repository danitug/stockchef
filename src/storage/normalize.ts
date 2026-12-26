import {
  AppModuleKey,
  AppStorageState,
  ContainerModel,
  EquipmentIssue,
  FormacoesModuleState,
  HaccpEntry,
  HandwashEntry,
  InterStoreRequestItem,
  LojaDatabase,
  LvModuleState,
  LvShiftPeriod,
  OperacoesModuleState,
  PlantaModuleState,
  PlantaPoint,
  PlantaZone,
  SafeCountEntry,
  StockChefState,
  StoreProfile,
  TimeClockEntry,
} from '../types';
import {
  CONTAINER_IDS,
  createDefaultContainers,
  createDefaultProducts,
  createInitialStorageState,
} from '../data/ocrSeedData';
import {
  CURRENT_LV_TEMPLATE_VERSION,
  createInitialLvState,
  getTodayDateKey,
} from '../data/lvSeedData';
import {
  CURRENT_FORMACOES_TEMPLATE_VERSION,
  createDefaultInitialPlans,
  createDefaultStaffList,
  createInitialFormacoesState,
  isDefaultTrainerName,
} from '../data/formacoesSeedData';
import { createInitialPlantaState } from '../data/plantaSeedData';
import { createInitialOperacoesState } from '../data/operacoesSeedData';

export const CURRENT_STOCKCHEF_VERSION = 8;

export function migrateProfile(
  profile: StoreProfile,
  fromVersion: number
): StoreProfile {
  const defaultContainers = createDefaultContainers();
  const defaultById: Record<string, ContainerModel> = {};
  for (const dc of defaultContainers) {
    defaultById[dc.id] = dc;
  }

  const migratedContainers: ContainerModel[] = profile.containers
    .filter(
      (c) =>
        !(
          fromVersion < 7 &&
          (c.id === 'cnt-normal-fundo' ||
            c.id === 'cnt-pequeno-fundo' ||
            c.id === 'cnt-grande-fundo')
        )
    )
    .map((c) => {
      const def = defaultById[c.id];
      if (fromVersion < 7 && def) {
        return {
          ...c,
          nome:
            c.id === CONTAINER_IDS.QUADRADO && c.nome === 'Panquecas'
              ? 'Quadrado'
              : c.nome,
          fixosLinha: def.fixosLinha,
          stockCaixas: def.stockCaixas,
        };
      }
      return {
        ...c,
        fixosLinha:
          typeof c.fixosLinha === 'number'
            ? c.fixosLinha
            : (def?.fixosLinha ?? 0),
      };
    });

  // Garantir novos modelos (Médio Fundo Preto, Quadrado, Shake)
  if (
    !migratedContainers.some(
      (c) => c.id === CONTAINER_IDS.MEDIO_FUNDO_PRETO
    )
  ) {
    const def = defaultById[CONTAINER_IDS.MEDIO_FUNDO_PRETO];
    if (def) {
      const idx = migratedContainers.findIndex(
        (c) => c.id === CONTAINER_IDS.MEDIO_FUNDO
      );
      if (idx >= 0) migratedContainers.splice(idx + 1, 0, def);
      else migratedContainers.push(def);
    }
  }
  for (const newId of [CONTAINER_IDS.QUADRADO, CONTAINER_IDS.SHAKE]) {
    if (!migratedContainers.some((c) => c.id === newId)) {
      const def = defaultById[newId];
      if (def) migratedContainers.push(def);
    }
  }

  let migratedProducts =
    fromVersion < 7
      ? profile.products.map((p) => {
          if (p.containerId === 'cnt-normal-fundo') {
            return { ...p, containerId: CONTAINER_IDS.MEDIO_FUNDO };
          }
          if (p.containerId === 'cnt-pequeno-fundo') {
            return { ...p, containerId: CONTAINER_IDS.MEDIO };
          }
          if (p.containerId === 'cnt-grande-fundo') {
            return { ...p, containerId: CONTAINER_IDS.GRANDE };
          }
          if (p.id === 'cebola-desidrat') {
            return {
              ...p,
              containerId: CONTAINER_IDS.GRANDE,
              capacidadePorRecipiente: 2,
            };
          }
          return p;
        })
      : profile.products;

  // Garantir produto Shakes Cebola
  if (
    fromVersion < 7 &&
    !migratedProducts.some((p) => p.id === 'shakes-cebola')
  ) {
    const shakesDef = createDefaultProducts().find(
      (p) => p.id === 'shakes-cebola'
    );
    if (shakesDef) {
      const idx = migratedProducts.findIndex((p) => p.id === 'cebola-desidrat');
      if (idx >= 0) {
        migratedProducts = [
          ...migratedProducts.slice(0, idx + 1),
          shakesDef,
          ...migratedProducts.slice(idx + 1),
        ];
      } else {
        migratedProducts = [...migratedProducts, shakesDef];
      }
    }
  }

  // Upgrade v7 -> v8: Alface L6 limitado a 12 Médios Fundos + 6 Médios de uso
  if (fromVersion < 8) {
    migratedProducts = migratedProducts.map((p) =>
      p.id === 'alface-l6'
        ? {
            ...p,
            nome: 'Alface L6 (Médio Fundo)',
            containerId: CONTAINER_IDS.MEDIO_FUNDO,
            capacidadePorRecipiente: 1,
            maxOperacional: 12,
          }
        : p
    );

    if (!migratedProducts.some((p) => p.id === 'alface-l6-medio')) {
      const l6MedioDef = createDefaultProducts().find(
        (p) => p.id === 'alface-l6-medio'
      );
      if (l6MedioDef) {
        const idx = migratedProducts.findIndex((p) => p.id === 'alface-l6');
        if (idx >= 0) {
          migratedProducts = [
            ...migratedProducts.slice(0, idx + 1),
            l6MedioDef,
            ...migratedProducts.slice(idx + 1),
          ];
        } else {
          migratedProducts = [...migratedProducts, l6MedioDef];
        }
      }
    }
  }

  // Propagar valores OCR para shakes-cebola e alface-l6-medio
  const migratedSheets =
    fromVersion < 8
      ? profile.sheets.map((s) => {
          const nextValues = { ...s.values };
          if (!nextValues['shakes-cebola'] && nextValues['cebola-desidrat']) {
            nextValues['shakes-cebola'] = { ...nextValues['cebola-desidrat'] };
          }
          if (!nextValues['alface-l6-medio'] && nextValues['alface-l6']) {
            nextValues['alface-l6-medio'] = { ...nextValues['alface-l6'] };
          }
          return { ...s, values: nextValues };
        })
      : profile.sheets;

  return {
    ...profile,
    containers: migratedContainers,
    products: migratedProducts,
    sheets: migratedSheets,
  };
}

function isValidProfile(obj: unknown): obj is StoreProfile {
  if (!obj || typeof obj !== 'object') return false;
  const p = obj as Record<string, unknown>;
  return (
    typeof p.id === 'string' &&
    typeof p.nome === 'string' &&
    typeof p.params === 'object' &&
    p.params !== null &&
    Array.isArray(p.containers) &&
    Array.isArray(p.guns) &&
    Array.isArray(p.products) &&
    Array.isArray(p.sheets)
  );
}

export function migrateStockChefState(
  parsed: AppStorageState
): StockChefState {
  const fromVersion = typeof parsed.version === 'number' ? parsed.version : 2;
  const validProfiles = (parsed.profiles || []).filter(isValidProfile);
  if (validProfiles.length === 0) {
    return createInitialStorageState();
  }
  const migratedProfiles = validProfiles.map((p) =>
    migrateProfile(p, fromVersion)
  );
  const hasActive = migratedProfiles.some(
    (p) => p.id === parsed.activeProfileId
  );
  return {
    version: CURRENT_STOCKCHEF_VERSION,
    activeProfileId: hasActive
      ? parsed.activeProfileId
      : migratedProfiles[0].id,
    profiles: migratedProfiles,
  };
}

function migrateLvShift(raw: unknown): 'almoco' | 'jantar' {
  if (raw === 'almoco' || raw === 'manha') return 'almoco';
  return 'jantar';
}

function migrateLvState(raw: LvModuleState): LvModuleState {
  // Upgrade to v3: clean old demo tasks/managers/logs, keep only real Tipologia Mall LV + real managers
  if ((raw.lvTemplateVersion ?? 1) < CURRENT_LV_TEMPLATE_VERSION) {
    return createInitialLvState();
  }

  const nextGerentePorTurno: Record<string, string> = {};
  if (raw.gerentePorTurno && typeof raw.gerentePorTurno === 'object') {
    for (const [k, v] of Object.entries(raw.gerentePorTurno)) {
      const m = k.match(/^(\d{4}-\d{2}-\d{2})_(manha|tarde|noite|almoco|jantar)$/);
      if (m) {
        nextGerentePorTurno[`${m[1]}_${migrateLvShift(m[2])}`] = v;
      } else {
        nextGerentePorTurno[k] = v;
      }
    }
  }

  return {
    ...raw,
    lvTemplateVersion: CURRENT_LV_TEMPLATE_VERSION,
    dataAtiva:
      typeof raw.dataAtiva === 'string' && raw.dataAtiva
        ? raw.dataAtiva
        : getTodayDateKey(),
    turnoAtivo: migrateLvShift(raw.turnoAtivo),
    ultimoTurno: {
      ...raw.ultimoTurno,
      turno: migrateLvShift(raw.ultimoTurno?.turno),
    },
    notasPassagem: (raw.notasPassagem || []).map((n) => ({
      ...n,
      turno: migrateLvShift(n.turno),
    })),
    logs: Array.isArray(raw.logs)
      ? raw.logs.map((l) => ({
          ...l,
          turno: migrateLvShift(l.turno),
        }))
      : [],
    gerentePorTurno: nextGerentePorTurno,
    planoParaleloPorTurno:
      raw.planoParaleloPorTurno && typeof raw.planoParaleloPorTurno === 'object'
        ? raw.planoParaleloPorTurno
        : {},
    kpisPorTurno:
      raw.kpisPorTurno && typeof raw.kpisPorTurno === 'object'
        ? raw.kpisPorTurno
        : {},
  };
}

function isValidLvState(raw: unknown): raw is LvModuleState {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.gerenteAtivo === 'string' &&
    Array.isArray(obj.checkpoints) &&
    Array.isArray(obj.objetivosSemanais) &&
    Array.isArray(obj.notasPassagem)
  );
}

function isValidFormacoesState(raw: unknown): raw is FormacoesModuleState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const obj = raw as Record<string, unknown>;
  return (
    Array.isArray(obj.stations) &&
    obj.stations.length > 0 &&
    Array.isArray(obj.staff) &&
    Array.isArray(obj.history)
  );
}

function isValidPlantaPoint(raw: unknown): raw is PlantaPoint {
  if (!raw || typeof raw !== 'object') return false;
  const p = raw as Record<string, unknown>;
  return (
    typeof p.x === 'number' &&
    Number.isFinite(p.x) &&
    typeof p.y === 'number' &&
    Number.isFinite(p.y)
  );
}

function isValidPlantaZone(raw: unknown): raw is PlantaZone {
  if (!raw || typeof raw !== 'object') return false;
  const z = raw as Record<string, unknown>;
  return (
    typeof z.id === 'string' &&
    z.id.trim().length > 0 &&
    typeof z.nome === 'string' &&
    Array.isArray(z.points) &&
    z.points.length >= 3 &&
    z.points.every(isValidPlantaPoint)
  );
}

function normalizePlantaState(raw: unknown): PlantaModuleState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return createInitialPlantaState();
  }
  const obj = raw as Record<string, unknown>;
  const imageDataUrl =
    typeof obj.imageDataUrl === 'string' && obj.imageDataUrl.trim()
      ? obj.imageDataUrl
      : null;
  const imageStoragePath =
    typeof obj.imageStoragePath === 'string' && obj.imageStoragePath.trim()
      ? obj.imageStoragePath.trim()
      : null;

  const stationPins: Record<string, PlantaPoint> = {};
  if (
    obj.stationPins &&
    typeof obj.stationPins === 'object' &&
    !Array.isArray(obj.stationPins)
  ) {
    for (const [stId, pt] of Object.entries(
      obj.stationPins as Record<string, unknown>
    )) {
      if (typeof stId === 'string' && stId.trim() && isValidPlantaPoint(pt)) {
        stationPins[stId] = {
          x: Math.max(0, Math.min(100, pt.x)),
          y: Math.max(0, Math.min(100, pt.y)),
        };
      }
    }
  }

  const shiftAssignments: Record<LvShiftPeriod, Record<string, string[]>> = {
    almoco: {},
    jantar: {},
  };
  if (
    obj.shiftAssignments &&
    typeof obj.shiftAssignments === 'object' &&
    !Array.isArray(obj.shiftAssignments)
  ) {
    const rawShifts = obj.shiftAssignments as Record<string, unknown>;
    for (const shift of ['almoco', 'jantar'] as const) {
      const shiftMap = rawShifts[shift];
      if (shiftMap && typeof shiftMap === 'object' && !Array.isArray(shiftMap)) {
        for (const [stId, ids] of Object.entries(
          shiftMap as Record<string, unknown>
        )) {
          if (typeof stId === 'string' && Array.isArray(ids)) {
            shiftAssignments[shift][stId] = ids.filter(
              (v): v is string => typeof v === 'string' && v.trim().length > 0
            );
          }
        }
      }
    }
  }

  if (!Array.isArray(obj.zones)) {
    return {
      imageDataUrl,
      imageStoragePath,
      zones: createInitialPlantaState().zones,
      stationPins,
      shiftAssignments,
    };
  }

  const zones: PlantaZone[] = obj.zones.filter(isValidPlantaZone).map((z) => ({
    id: z.id,
    nome: z.nome.trim() || 'Zona',
    points: z.points.map((p) => ({
      x: Math.max(0, Math.min(100, p.x)),
      y: Math.max(0, Math.min(100, p.y)),
    })),
    lvZona: typeof z.lvZona === 'string' && z.lvZona.trim() ? z.lvZona : undefined,
  }));

  return {
    imageDataUrl,
    imageStoragePath,
    zones,
    stationPins,
    shiftAssignments,
  };
}

function normalizeOperacoesState(raw: unknown): OperacoesModuleState {
  const defaults = createInitialOperacoesState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaults;
  }
  const obj = raw as Record<string, unknown>;
  const pv =
    obj.previsaoVendas &&
    typeof obj.previsaoVendas === 'object' &&
    !Array.isArray(obj.previsaoVendas)
      ? (obj.previsaoVendas as Record<string, unknown>)
      : {};

  return {
    manutencao: Array.isArray(obj.manutencao)
      ? (obj.manutencao.filter(
          (i): i is EquipmentIssue =>
            Boolean(i && typeof i === 'object' && typeof (i as EquipmentIssue).id === 'string')
        ))
      : defaults.manutencao,
    expectedSafeEur:
      typeof obj.expectedSafeEur === 'number' && Number.isFinite(obj.expectedSafeEur)
        ? Math.max(0, obj.expectedSafeEur)
        : defaults.expectedSafeEur,
    cofre: Array.isArray(obj.cofre)
      ? (obj.cofre.filter(
          (c): c is SafeCountEntry =>
            Boolean(c && typeof c === 'object' && typeof (c as SafeCountEntry).id === 'string')
        ))
      : defaults.cofre,
    handwashIntervalMinutes:
      obj.handwashIntervalMinutes === 30 ? 30 : 60,
    handwashLogs: Array.isArray(obj.handwashLogs)
      ? (obj.handwashLogs.filter(
          (h): h is HandwashEntry =>
            Boolean(h && typeof h === 'object' && typeof (h as HandwashEntry).id === 'string')
        ))
      : defaults.handwashLogs,
    haccpLogs: Array.isArray(obj.haccpLogs)
      ? (obj.haccpLogs.filter(
          (h): h is HaccpEntry =>
            Boolean(h && typeof h === 'object' && typeof (h as HaccpEntry).id === 'string')
        ))
      : defaults.haccpLogs,
    picagens: Array.isArray(obj.picagens)
      ? (obj.picagens.filter(
          (p): p is TimeClockEntry =>
            Boolean(p && typeof p === 'object' && typeof (p as TimeClockEntry).id === 'string')
        ))
      : defaults.picagens,
    interStore: Array.isArray(obj.interStore)
      ? (obj.interStore.filter(
          (r): r is InterStoreRequestItem =>
            Boolean(r && typeof r === 'object' && typeof (r as InterStoreRequestItem).id === 'string')
        ))
      : defaults.interStore,
    previsaoVendas: {
      baseSalesEur:
        typeof pv.baseSalesEur === 'number' && Number.isFinite(pv.baseSalesEur)
          ? Math.max(0, pv.baseSalesEur)
          : defaults.previsaoVendas.baseSalesEur,
      activeEventTags: Array.isArray(pv.activeEventTags)
        ? pv.activeEventTags.filter((t): t is string => typeof t === 'string')
        : defaults.previsaoVendas.activeEventTags,
      scheduledHours:
        typeof pv.scheduledHours === 'number' && Number.isFinite(pv.scheduledHours)
          ? Math.max(1, pv.scheduledHours)
          : defaults.previsaoVendas.scheduledHours,
      hourlyLaborCostEur:
        typeof pv.hourlyLaborCostEur === 'number' && Number.isFinite(pv.hourlyLaborCostEur)
          ? Math.max(0, pv.hourlyLaborCostEur)
          : defaults.previsaoVendas.hourlyLaborCostEur,
      targetSpmhEur:
        typeof pv.targetSpmhEur === 'number' && Number.isFinite(pv.targetSpmhEur)
          ? Math.max(1, pv.targetSpmhEur)
          : defaults.previsaoVendas.targetSpmhEur,
      maxLaborPct:
        typeof pv.maxLaborPct === 'number' && Number.isFinite(pv.maxLaborPct)
          ? Math.max(1, pv.maxLaborPct)
          : defaults.previsaoVendas.maxLaborPct,
    },
  };
}

export function createInitialLojaDatabase(): LojaDatabase {
  const stockchef = createInitialStorageState();
  const active =
    stockchef.profiles.find((p) => p.id === stockchef.activeProfileId) ||
    stockchef.profiles[0];
  return {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    lojaNome: active?.nome || 'Loja Principal',
    modules: {
      stockchef,
      lv: createInitialLvState(),
      formacoes: createInitialFormacoesState(),
      planta: createInitialPlantaState(),
      operacoes: createInitialOperacoesState(),
    },
  };
}

export function wrapStockChefState(
  stockchef: StockChefState,
  existingLv?: LvModuleState,
  existingFormacoes?: FormacoesModuleState,
  existingPlanta?: PlantaModuleState,
  existingOperacoes?: OperacoesModuleState
): LojaDatabase {
  const migrated = migrateStockChefState(stockchef);
  const active =
    migrated.profiles.find((p) => p.id === migrated.activeProfileId) ||
    migrated.profiles[0];
  return {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    lojaNome: active?.nome || 'Loja Principal',
    modules: {
      stockchef: migrated,
      lv: existingLv && isValidLvState(existingLv) ? existingLv : createInitialLvState(),
      formacoes:
        existingFormacoes && isValidFormacoesState(existingFormacoes)
          ? existingFormacoes
          : createInitialFormacoesState(),
      planta: existingPlanta
        ? normalizePlantaState(existingPlanta)
        : createInitialPlantaState(),
      operacoes: existingOperacoes
        ? normalizeOperacoesState(existingOperacoes)
        : createInitialOperacoesState(),
    },
  };
}

function normalizeFormacoesState(raw: unknown): FormacoesModuleState {
  if (!isValidFormacoesState(raw)) {
    return createInitialFormacoesState();
  }
  const initialPlans =
    Array.isArray(raw.initialPlans) && raw.initialPlans.length > 0
      ? raw.initialPlans
      : createDefaultInitialPlans();
  if ((raw.formacoesTemplateVersion ?? 1) < CURRENT_FORMACOES_TEMPLATE_VERSION) {
    return {
      formacoesTemplateVersion: CURRENT_FORMACOES_TEMPLATE_VERSION,
      stations: raw.stations,
      staff: createDefaultStaffList(raw.stations),
      presentStaffIds: [],
      history: [],
      initialPlans,
    };
  }
  return {
    ...raw,
    formacoesTemplateVersion: CURRENT_FORMACOES_TEMPLATE_VERSION,
    staff: raw.staff.map((s) => ({
      ...s,
      treinador:
        typeof s.treinador === 'boolean'
          ? s.treinador
          : isDefaultTrainerName(s.nome),
    })),
    initialPlans,
  };
}

export function normalizeModuleState<K extends AppModuleKey>(
  moduleKey: K,
  raw: unknown
): LojaDatabase['modules'][K] {
  switch (moduleKey) {
    case 'stockchef': {
      if (raw && typeof raw === 'object') {
        const sc = raw as AppStorageState;
        if (Array.isArray(sc.profiles) && sc.profiles.length > 0) {
          const validProfiles = sc.profiles.filter(isValidProfile);
          if (validProfiles.length > 0) {
            return migrateStockChefState({
              ...sc,
              profiles: validProfiles,
            }) as LojaDatabase['modules'][K];
          }
        }
      }
      return createInitialStorageState() as LojaDatabase['modules'][K];
    }
    case 'lv': {
      return (
        isValidLvState(raw) ? migrateLvState(raw) : createInitialLvState()
      ) as LojaDatabase['modules'][K];
    }
    case 'formacoes': {
      return normalizeFormacoesState(raw) as LojaDatabase['modules'][K];
    }
    case 'planta': {
      return normalizePlantaState(raw) as LojaDatabase['modules'][K];
    }
    case 'operacoes': {
      return normalizeOperacoesState(raw) as LojaDatabase['modules'][K];
    }
    default: {
      const _exhaustive: never = moduleKey;
      throw new Error(`Unknown module key: ${String(_exhaustive)}`);
    }
  }
}

export function normalizeToLojaDatabase(raw: unknown): LojaDatabase | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  // New LojaDatabase v1 format
  if (
    obj.schemaVersion === 1 &&
    obj.modules &&
    typeof obj.modules === 'object'
  ) {
    const modules = obj.modules as Record<string, unknown>;
    const sc = modules.stockchef as AppStorageState | undefined;
    if (
      sc &&
      typeof sc === 'object' &&
      Array.isArray(sc.profiles) &&
      sc.profiles.length > 0
    ) {
      const validProfiles = sc.profiles.filter(isValidProfile);
      if (validProfiles.length === 0) return null;
      const migrated = migrateStockChefState({
        ...sc,
        profiles: validProfiles,
      });
      const active =
        migrated.profiles.find((p) => p.id === migrated.activeProfileId) ||
        migrated.profiles[0];
      const lv: LvModuleState = isValidLvState(modules.lv)
        ? migrateLvState(modules.lv)
        : createInitialLvState();
      const formacoes: FormacoesModuleState = isValidFormacoesState(
        modules.formacoes
      )
        ? (modules.formacoes.formacoesTemplateVersion ?? 1) <
          CURRENT_FORMACOES_TEMPLATE_VERSION
          ? {
              formacoesTemplateVersion: CURRENT_FORMACOES_TEMPLATE_VERSION,
              stations: modules.formacoes.stations,
              staff: createDefaultStaffList(modules.formacoes.stations),
              presentStaffIds: [],
              history: [],
              initialPlans:
                Array.isArray(modules.formacoes.initialPlans) &&
                modules.formacoes.initialPlans.length > 0
                  ? modules.formacoes.initialPlans
                  : createDefaultInitialPlans(),
            }
          : {
              ...modules.formacoes,
              formacoesTemplateVersion: CURRENT_FORMACOES_TEMPLATE_VERSION,
              initialPlans:
                Array.isArray(modules.formacoes.initialPlans) &&
                modules.formacoes.initialPlans.length > 0
                  ? modules.formacoes.initialPlans
                  : createDefaultInitialPlans(),
            }
        : createInitialFormacoesState();
      return {
        schemaVersion: 1,
        updatedAt:
          typeof obj.updatedAt === 'string'
            ? obj.updatedAt
            : new Date().toISOString(),
        lojaNome:
          typeof obj.lojaNome === 'string' && obj.lojaNome.trim()
            ? obj.lojaNome
            : active?.nome || 'Loja Principal',
        modules: {
          stockchef: migrated,
          lv,
          formacoes,
          planta: normalizePlantaState(modules.planta),
          operacoes: normalizeOperacoesState(modules.operacoes),
        },
      };
    }
    return null;
  }

  // Legacy AppStorageState (profiles array)
  if (Array.isArray(obj.profiles) && obj.profiles.length > 0) {
    const validProfiles = obj.profiles.filter(isValidProfile);
    if (validProfiles.length === 0) return null;
    const activeId =
      typeof obj.activeProfileId === 'string'
        ? obj.activeProfileId
        : validProfiles[0].id;
    const version = typeof obj.version === 'number' ? obj.version : 2;
    return wrapStockChefState({
      version,
      activeProfileId: activeId,
      profiles: validProfiles,
    });
  }

  // Legacy single StoreProfile
  if (isValidProfile(obj)) {
    return wrapStockChefState({
      version: 2,
      activeProfileId: obj.id,
      profiles: [obj],
    });
  }

  return null;
}
