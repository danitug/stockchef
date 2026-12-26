import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppModuleKey,
  AppStorageState,
  ContainerModel,
  FormacoesModuleState,
  GlobalParams,
  GunModel,
  LojaDatabase,
  LvModuleState,
  OcrProductDayValue,
  OcrSheetDay,
  OperacoesModuleState,
  PlantaModuleState,
  ProductConfig,
  SaveStatus,
  StoreProfile,
} from '../types';
import { createDefaultProfile, generateId } from '../data/ocrSeedData';
import { createInitialLvState } from '../data/lvSeedData';
import { createInitialFormacoesState } from '../data/formacoesSeedData';
import { createInitialOperacoesState } from '../data/operacoesSeedData';
import { createStorageAdapter } from '../storage';
import { MODULE_KEYS, ModuleVersions } from '../storage/types';
import {
  createInitialLojaDatabase,
  normalizeModuleState,
  normalizeToLojaDatabase,
  wrapStockChefState,
} from '../storage/normalize';

const THEME_KEY = 'mcd_stockchef_theme';
const SAVE_DEBOUNCE_MS = 800;

interface PendingBackupEntry<K extends AppModuleKey = AppModuleKey> {
  moduleKey: K;
  data: LojaDatabase['modules'][K];
  lojaNome: string;
  timestamp: string;
  pendingSync: true;
}

function getPendingStorageKey(lojaKey: string, moduleKey: AppModuleKey): string {
  return `mcd_ops_pending_${lojaKey}_${moduleKey}`;
}

function writePendingBackup<K extends AppModuleKey>(
  lojaKey: string,
  moduleKey: K,
  data: LojaDatabase['modules'][K],
  lojaNome: string
): void {
  try {
    const entry: PendingBackupEntry<K> = {
      moduleKey,
      data,
      lojaNome,
      timestamp: new Date().toISOString(),
      pendingSync: true,
    };
    localStorage.setItem(
      getPendingStorageKey(lojaKey, moduleKey),
      JSON.stringify(entry)
    );
  } catch {
    // Ignore localStorage quota / privacy mode errors
  }
}

function removePendingBackup(lojaKey: string, moduleKey: AppModuleKey): void {
  try {
    localStorage.removeItem(getPendingStorageKey(lojaKey, moduleKey));
  } catch {
    // Ignore storage errors
  }
}

function readPendingBackups(lojaKey: string): PendingBackupEntry[] {
  const entries: PendingBackupEntry[] = [];
  for (const key of MODULE_KEYS) {
    try {
      const raw = localStorage.getItem(getPendingStorageKey(lojaKey, key));
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<PendingBackupEntry>;
      if (parsed && parsed.pendingSync === true && parsed.data !== undefined) {
        entries.push({
          moduleKey: key,
          data: normalizeModuleState(key, parsed.data),
          lojaNome:
            typeof parsed.lojaNome === 'string' && parsed.lojaNome.trim()
              ? parsed.lojaNome
              : '',
          timestamp:
            typeof parsed.timestamp === 'string'
              ? parsed.timestamp
              : new Date().toISOString(),
          pendingSync: true,
        });
      }
    } catch {
      // Ignore corrupt entry
    }
  }
  return entries;
}

export type ThemeMode = 'light' | 'dark';

function emptyVersions(): ModuleVersions {
  return {
    stockchef: null,
    lv: null,
    formacoes: null,
    planta: null,
    operacoes: null,
  };
}

function loadInitialTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export function useStoreProfiles() {
  const adapter = useMemo(() => createStorageAdapter(), []);
  const [db, setDb] = useState<LojaDatabase>(createInitialLojaDatabase);
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('loading');
  const [conflictedModules, setConflictedModules] = useState<AppModuleKey[]>(
    []
  );
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  const dbRef = useRef<LojaDatabase>(db);
  dbRef.current = db;

  const isHydratedRef = useRef(false);
  const moduleVersionsRef = useRef<ModuleVersions>(emptyVersions());
  const saveTimersRef = useRef<Partial<Record<AppModuleKey, number>>>({});
  const inFlightRef = useRef<Partial<Record<AppModuleKey, boolean>>>({});
  const resaveQueuedRef = useRef<Partial<Record<AppModuleKey, boolean>>>({});
  const pendingRef = useRef<Set<AppModuleKey>>(new Set());
  const failedRef = useRef<Set<AppModuleKey>>(new Set());
  const conflictedRef = useRef<Set<AppModuleKey>>(new Set());

  const syncPendingCount = useCallback(() => {
    const union = new Set<AppModuleKey>([
      ...pendingRef.current,
      ...failedRef.current,
    ]);
    setPendingSyncCount(union.size);
  }, []);

  const recomputeSaveStatus = useCallback(() => {
    syncPendingCount();
    if (!isHydratedRef.current) return;
    if (failedRef.current.size > 0 || conflictedRef.current.size > 0) {
      setSaveStatus('error');
    } else if (
      pendingRef.current.size > 0 ||
      MODULE_KEYS.some((k) => Boolean(inFlightRef.current[k]))
    ) {
      setSaveStatus('saving');
    } else {
      setSaveStatus('saved');
    }
  }, [syncPendingCount]);

  const syncConflictedState = useCallback(() => {
    setConflictedModules(Array.from(conflictedRef.current));
  }, []);

  const flushModuleSave = useCallback(
    async (moduleKey: AppModuleKey) => {
      if (!isHydratedRef.current) return;
      if (conflictedRef.current.has(moduleKey)) {
        recomputeSaveStatus();
        return;
      }

      if (inFlightRef.current[moduleKey]) {
        resaveQueuedRef.current[moduleKey] = true;
        return;
      }

      inFlightRef.current[moduleKey] = true;
      resaveQueuedRef.current[moduleKey] = false;
      recomputeSaveStatus();

      const snapshotDb = dbRef.current;
      const payload = snapshotDb.modules[moduleKey];
      const expectedUpdatedAt = moduleVersionsRef.current[moduleKey];

      try {
        const result = await adapter.saveModule(
          moduleKey,
          payload,
          snapshotDb.lojaNome,
          expectedUpdatedAt
        );

        if (result.status === 'conflict') {
          conflictedRef.current.add(moduleKey);
          failedRef.current.delete(moduleKey);
          resaveQueuedRef.current[moduleKey] = false;
          syncConflictedState();
        } else {
          moduleVersionsRef.current[moduleKey] = result.updatedAt;
          failedRef.current.delete(moduleKey);
          if (!resaveQueuedRef.current[moduleKey]) {
            pendingRef.current.delete(moduleKey);
            if (adapter.isCloud) {
              removePendingBackup(adapter.lojaKey, moduleKey);
            }
          }
        }
      } catch {
        failedRef.current.add(moduleKey);
        pendingRef.current.add(moduleKey);
      } finally {
        inFlightRef.current[moduleKey] = false;

        if (
          resaveQueuedRef.current[moduleKey] &&
          !conflictedRef.current.has(moduleKey)
        ) {
          resaveQueuedRef.current[moduleKey] = false;
          void flushModuleSave(moduleKey);
        } else {
          recomputeSaveStatus();
        }
      }
    },
    [adapter, recomputeSaveStatus, syncConflictedState]
  );

  const scheduleModuleSave = useCallback(
    (moduleKey: AppModuleKey) => {
      if (!isHydratedRef.current) return;

      pendingRef.current.add(moduleKey);
      if (adapter.isCloud) {
        writePendingBackup(
          adapter.lojaKey,
          moduleKey,
          dbRef.current.modules[moduleKey],
          dbRef.current.lojaNome
        );
      }

      const existing = saveTimersRef.current[moduleKey];
      if (existing !== undefined) {
        window.clearTimeout(existing);
      }

      recomputeSaveStatus();

      saveTimersRef.current[moduleKey] = window.setTimeout(() => {
        delete saveTimersRef.current[moduleKey];
        void flushModuleSave(moduleKey);
      }, SAVE_DEBOUNCE_MS);
    },
    [adapter.isCloud, adapter.lojaKey, flushModuleSave, recomputeSaveStatus]
  );

  const retryPendingSaves = useCallback(() => {
    if (!isHydratedRef.current) return;
    const keys = Array.from(
      new Set<AppModuleKey>([...pendingRef.current, ...failedRef.current])
    ).filter((k) => !conflictedRef.current.has(k));

    if (keys.length === 0) return;

    for (const k of keys) {
      const existing = saveTimersRef.current[k];
      if (existing !== undefined) {
        window.clearTimeout(existing);
        delete saveTimersRef.current[k];
      }
      failedRef.current.delete(k);
      void flushModuleSave(k);
    }
    recomputeSaveStatus();
  }, [flushModuleSave, recomputeSaveStatus]);

  // Initial load from storage adapter (+ recover any pendingSync local backups)
  useEffect(() => {
    let cancelled = false;
    setSaveStatus('loading');

    const applyPendingBackups = (baseDb: LojaDatabase) => {
      if (!adapter.isCloud) return false;
      const backups = readPendingBackups(adapter.lojaKey);
      if (backups.length === 0) return false;

      const nextModules = { ...baseDb.modules };
      let nextLojaNome = baseDb.lojaNome;
      for (const entry of backups) {
        (nextModules as Record<AppModuleKey, unknown>)[entry.moduleKey] =
          entry.data;
        if (entry.moduleKey === 'stockchef' && entry.lojaNome) {
          nextLojaNome = entry.lojaNome;
        }
        pendingRef.current.add(entry.moduleKey);
        failedRef.current.add(entry.moduleKey);
      }
      const merged: LojaDatabase = {
        ...baseDb,
        lojaNome: nextLojaNome,
        modules: nextModules,
      };
      dbRef.current = merged;
      setDb(merged);
      return true;
    };

    adapter
      .loadAll()
      .then((loaded) => {
        if (cancelled) return;
        const baseDb = loaded ? loaded.db : dbRef.current;
        if (loaded) {
          moduleVersionsRef.current = { ...loaded.versions };
          dbRef.current = loaded.db;
          setDb(loaded.db);
        }
        isHydratedRef.current = true;

        const hasRecovered = applyPendingBackups(baseDb);
        if (hasRecovered) {
          recomputeSaveStatus();
          if (typeof navigator === 'undefined' || navigator.onLine !== false) {
            retryPendingSaves();
          }
        } else {
          setSaveStatus('saved');
        }
      })
      .catch(() => {
        if (cancelled) return;
        isHydratedRef.current = true;
        applyPendingBackups(dbRef.current);
        syncPendingCount();
        setSaveStatus('error');
      });

    return () => {
      cancelled = true;
      for (const k of MODULE_KEYS) {
        const t = saveTimersRef.current[k];
        if (t !== undefined) {
          window.clearTimeout(t);
          delete saveTimersRef.current[k];
        }
      }
    };
  }, [adapter, recomputeSaveStatus, retryPendingSaves, syncPendingCount]);

  // Auto-retry when browser comes back online
  useEffect(() => {
    if (!adapter.isCloud) return;

    const handleOnline = () => {
      if (pendingRef.current.size > 0 || failedRef.current.size > 0) {
        retryPendingSaves();
      }
    };

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [adapter.isCloud, retryPendingSaves]);

  // Warn user before closing/reloading if unsynced changes exist
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const hasTimers = MODULE_KEYS.some(
        (k) => saveTimersRef.current[k] !== undefined
      );
      const hasInFlight = MODULE_KEYS.some((k) =>
        Boolean(inFlightRef.current[k])
      );
      if (
        pendingRef.current.size > 0 ||
        failedRef.current.size > 0 ||
        hasTimers ||
        hasInFlight
      ) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  // Silent refetch when user returns to tab / unlocks phone
  useEffect(() => {
    if (!adapter.isCloud) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (!isHydratedRef.current) return;

      adapter
        .loadAll()
        .then((loaded) => {
          if (!loaded) return;

          let changed = false;
          const nextModules = { ...dbRef.current.modules };
          let nextLojaNome = dbRef.current.lojaNome;
          let nextUpdatedAt = dbRef.current.updatedAt;

          for (const key of MODULE_KEYS) {
            const isDirty =
              pendingRef.current.has(key) ||
              saveTimersRef.current[key] !== undefined ||
              Boolean(inFlightRef.current[key]) ||
              conflictedRef.current.has(key) ||
              failedRef.current.has(key);

            if (isDirty) continue;

            const remoteVersion = loaded.versions[key];
            if (
              remoteVersion !== null &&
              remoteVersion !== moduleVersionsRef.current[key]
            ) {
              (nextModules as Record<AppModuleKey, unknown>)[key] =
                loaded.db.modules[key];
              moduleVersionsRef.current[key] = remoteVersion;
              if (remoteVersion > nextUpdatedAt) nextUpdatedAt = remoteVersion;
              if (key === 'stockchef') nextLojaNome = loaded.db.lojaNome;
              changed = true;
            }
          }

          if (changed) {
            const merged: LojaDatabase = {
              ...dbRef.current,
              updatedAt: nextUpdatedAt,
              lojaNome: nextLojaNome,
              modules: nextModules,
            };
            dbRef.current = merged;
            setDb(merged);
          }
        })
        .catch(() => {
          // Silent failure on background refetch
        });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [adapter]);

  // Reload a specific conflicted module from cloud
  const reloadConflictedModule = useCallback(
    async (moduleKey: AppModuleKey) => {
      try {
        const loaded = await adapter.loadModule(moduleKey);
        if (!loaded) {
          conflictedRef.current.delete(moduleKey);
          pendingRef.current.delete(moduleKey);
          failedRef.current.delete(moduleKey);
          syncConflictedState();
          recomputeSaveStatus();
          return;
        }

        const nextDb: LojaDatabase = {
          ...dbRef.current,
          updatedAt:
            loaded.updatedAt > dbRef.current.updatedAt
              ? loaded.updatedAt
              : dbRef.current.updatedAt,
          lojaNome:
            moduleKey === 'stockchef' && loaded.lojaNome
              ? loaded.lojaNome
              : dbRef.current.lojaNome,
          modules: {
            ...dbRef.current.modules,
            [moduleKey]: loaded.data,
          },
        };

        dbRef.current = nextDb;
        moduleVersionsRef.current[moduleKey] = loaded.updatedAt;
        pendingRef.current.delete(moduleKey);
        failedRef.current.delete(moduleKey);
        conflictedRef.current.delete(moduleKey);
        resaveQueuedRef.current[moduleKey] = false;
        if (adapter.isCloud) {
          removePendingBackup(adapter.lojaKey, moduleKey);
        }

        const existingTimer = saveTimersRef.current[moduleKey];
        if (existingTimer !== undefined) {
          window.clearTimeout(existingTimer);
          delete saveTimersRef.current[moduleKey];
        }

        setDb(nextDb);
        syncConflictedState();
        recomputeSaveStatus();
      } catch {
        setSaveStatus('error');
      }
    },
    [adapter, recomputeSaveStatus, syncConflictedState]
  );

  const reloadAllConflicted = useCallback(async () => {
    const keys = Array.from(conflictedRef.current);
    await Promise.all(keys.map((k) => reloadConflictedModule(k)));
  }, [reloadConflictedModule]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore
    }
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const state: AppStorageState = db.modules.stockchef;

  const activeProfile: StoreProfile = useMemo(() => {
    return (
      state.profiles.find((p) => p.id === state.activeProfileId) ||
      state.profiles[0]
    );
  }, [state]);

  const updateStockChef = useCallback(
    (updater: (prev: AppStorageState) => AppStorageState) => {
      const prevDb = dbRef.current;
      const nextSC = updater(prevDb.modules.stockchef);
      const nextActive =
        nextSC.profiles.find((p) => p.id === nextSC.activeProfileId) ||
        nextSC.profiles[0];
      const nextDb: LojaDatabase = {
        ...prevDb,
        updatedAt: new Date().toISOString(),
        lojaNome: nextActive?.nome || prevDb.lojaNome,
        modules: {
          ...prevDb.modules,
          stockchef: nextSC,
        },
      };
      dbRef.current = nextDb;
      setDb(nextDb);
      scheduleModuleSave('stockchef');
    },
    [scheduleModuleSave]
  );

  const updateActiveProfile = useCallback(
    (updater: (profile: StoreProfile) => StoreProfile) => {
      updateStockChef((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === prev.activeProfileId
            ? { ...updater(p), updatedAt: new Date().toISOString() }
            : p
        ),
      }));
    },
    [updateStockChef]
  );

  // Global params
  const updateParams = useCallback(
    (patch: Partial<GlobalParams>) => {
      updateActiveProfile((p) => ({
        ...p,
        params: { ...p.params, ...patch },
      }));
    },
    [updateActiveProfile]
  );

  // Products CRUD
  const addProduct = useCallback(
    (item: Omit<ProductConfig, 'id'>) => {
      const newProduct: ProductConfig = { ...item, id: generateId('prd') };
      updateActiveProfile((p) => ({
        ...p,
        products: [...p.products, newProduct],
      }));
      return newProduct;
    },
    [updateActiveProfile]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Omit<ProductConfig, 'id'>>) => {
      updateActiveProfile((p) => ({
        ...p,
        products: p.products.map((prod) =>
          prod.id === id ? { ...prod, ...patch } : prod
        ),
      }));
    },
    [updateActiveProfile]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      updateActiveProfile((p) => ({
        ...p,
        products: p.products.filter((prod) => prod.id !== id),
        sheets: p.sheets.map((s) => {
          const nextValues = { ...s.values };
          delete nextValues[id];
          return { ...s, values: nextValues };
        }),
      }));
    },
    [updateActiveProfile]
  );

  // Containers CRUD
  const addContainer = useCallback(
    (item: Omit<ContainerModel, 'id'>) => {
      const created: ContainerModel = { ...item, id: generateId('cnt') };
      updateActiveProfile((p) => ({
        ...p,
        containers: [...p.containers, created],
      }));
      return created;
    },
    [updateActiveProfile]
  );

  const updateContainer = useCallback(
    (id: string, patch: Partial<Omit<ContainerModel, 'id'>>) => {
      updateActiveProfile((p) => ({
        ...p,
        containers: p.containers.map((c) =>
          c.id === id ? { ...c, ...patch } : c
        ),
      }));
    },
    [updateActiveProfile]
  );

  const deleteContainer = useCallback(
    (id: string) => {
      updateActiveProfile((p) => {
        const remaining = p.containers.filter((c) => c.id !== id);
        const fallbackId = remaining[0]?.id ?? '';
        return {
          ...p,
          containers: remaining,
          products: p.products.map((prod) =>
            prod.containerId === id
              ? { ...prod, containerId: fallbackId }
              : prod
          ),
        };
      });
    },
    [updateActiveProfile]
  );

  // Guns CRUD
  const addGun = useCallback(
    (item: Omit<GunModel, 'id'>) => {
      const created: GunModel = { ...item, id: generateId('gun') };
      updateActiveProfile((p) => ({
        ...p,
        guns: [...p.guns, created],
      }));
      return created;
    },
    [updateActiveProfile]
  );

  const updateGun = useCallback(
    (id: string, patch: Partial<Omit<GunModel, 'id'>>) => {
      updateActiveProfile((p) => ({
        ...p,
        guns: p.guns.map((g) => (g.id === id ? { ...g, ...patch } : g)),
      }));
    },
    [updateActiveProfile]
  );

  const deleteGun = useCallback(
    (id: string) => {
      updateActiveProfile((p) => {
        const remaining = p.guns.filter((g) => g.id !== id);
        const fallbackId = remaining[0]?.id ?? '';
        return {
          ...p,
          guns: remaining,
          products: p.products.map((prod) =>
            prod.gunId === id ? { ...prod, gunId: fallbackId } : prod
          ),
        };
      });
    },
    [updateActiveProfile]
  );

  // OCR Sheets CRUD
  const addSheet = useCallback(
    (dataLabel: string, vendas: number) => {
      updateActiveProfile((p) => {
        const template = p.sheets[p.sheets.length - 1];
        const clonedValues: Record<string, OcrProductDayValue> = {};
        if (template) {
          for (const [key, val] of Object.entries(template.values)) {
            clonedValues[key] = { ...val };
          }
        }
        const nextSheet: OcrSheetDay = {
          id: generateId('sheet'),
          dataLabel: dataLabel.trim() || 'Novo dia',
          vendas: Math.max(0, vendas),
          values: clonedValues,
        };
        return {
          ...p,
          sheets: [...p.sheets, nextSheet],
        };
      });
    },
    [updateActiveProfile]
  );

  const importOcrSheet = useCallback(
    (
      dataLabel: string,
      vendas: number,
      extractedValues: Record<string, OcrProductDayValue>
    ) => {
      updateActiveProfile((p) => {
        const template = p.sheets[p.sheets.length - 1];
        const mergedValues: Record<string, OcrProductDayValue> = {};
        if (template) {
          for (const [key, val] of Object.entries(template.values)) {
            mergedValues[key] = { ...val };
          }
        }
        for (const [key, val] of Object.entries(extractedValues)) {
          mergedValues[key] = {
            ...(mergedValues[key] || {}),
            ...val,
          };
        }
        const nextSheet: OcrSheetDay = {
          id: generateId('sheet'),
          dataLabel: dataLabel.trim() || 'Folha IA',
          vendas: Math.max(0, vendas),
          values: mergedValues,
        };
        return {
          ...p,
          sheets: [...p.sheets, nextSheet],
        };
      });
    },
    [updateActiveProfile]
  );

  const updateSheetMeta = useCallback(
    (
      sheetId: string,
      patch: Partial<Pick<OcrSheetDay, 'dataLabel' | 'vendas'>>
    ) => {
      updateActiveProfile((p) => ({
        ...p,
        sheets: p.sheets.map((s) =>
          s.id === sheetId ? { ...s, ...patch } : s
        ),
      }));
    },
    [updateActiveProfile]
  );

  const updateSheetValue = useCallback(
    (
      sheetId: string,
      productId: string,
      patch: Partial<OcrProductDayValue>
    ) => {
      updateActiveProfile((p) => ({
        ...p,
        sheets: p.sheets.map((s) => {
          if (s.id !== sheetId) return s;
          return {
            ...s,
            values: {
              ...s.values,
              [productId]: {
                ...(s.values[productId] || {}),
                ...patch,
              },
            },
          };
        }),
      }));
    },
    [updateActiveProfile]
  );

  const deleteSheet = useCallback(
    (sheetId: string) => {
      updateActiveProfile((p) => {
        if (p.sheets.length <= 1) return p;
        return {
          ...p,
          sheets: p.sheets.filter((s) => s.id !== sheetId),
        };
      });
    },
    [updateActiveProfile]
  );

  // Store profile management
  const switchProfile = useCallback(
    (profileId: string) => {
      updateStockChef((prev) => ({ ...prev, activeProfileId: profileId }));
    },
    [updateStockChef]
  );

  const createProfile = useCallback(
    (nome: string, mode: 'default' | 'clone') => {
      const newId = generateId('loja');
      updateStockChef((prev) => {
        const current =
          prev.profiles.find((p) => p.id === prev.activeProfileId) ||
          prev.profiles[0];
        const created: StoreProfile =
          mode === 'clone'
            ? {
                ...JSON.parse(JSON.stringify(current)),
                id: newId,
                nome: nome.trim() || 'Nova Loja',
                updatedAt: new Date().toISOString(),
              }
            : createDefaultProfile(newId, nome.trim() || 'Nova Loja');
        return {
          ...prev,
          activeProfileId: created.id,
          profiles: [...prev.profiles, created],
        };
      });
    },
    [updateStockChef]
  );

  const renameProfile = useCallback(
    (profileId: string, nome: string) => {
      const trimmed = nome.trim();
      if (!trimmed) return;
      updateStockChef((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === profileId
            ? { ...p, nome: trimmed, updatedAt: new Date().toISOString() }
            : p
        ),
      }));
    },
    [updateStockChef]
  );

  const deleteProfile = useCallback(
    (profileId: string) => {
      updateStockChef((prev) => {
        if (prev.profiles.length <= 1) return prev;
        const remaining = prev.profiles.filter((p) => p.id !== profileId);
        return {
          ...prev,
          activeProfileId:
            prev.activeProfileId === profileId
              ? remaining[0].id
              : prev.activeProfileId,
          profiles: remaining,
        };
      });
    },
    [updateStockChef]
  );

  const resetActiveProfileToOrigin = useCallback(() => {
    updateActiveProfile((p) => createDefaultProfile(p.id, p.nome));
  }, [updateActiveProfile]);

  const replaceState = useCallback(
    (nextState: LojaDatabase | AppStorageState) => {
      const prevDb = dbRef.current;
      let nextDb: LojaDatabase;
      let dirtyKeys: AppModuleKey[];

      if ('schemaVersion' in nextState && nextState.schemaVersion === 1) {
        const normalized = normalizeToLojaDatabase(nextState);
        if (!normalized) return;
        nextDb = normalized;
        dirtyKeys = [...MODULE_KEYS];
      } else {
        nextDb = wrapStockChefState(
          nextState as AppStorageState,
          prevDb.modules.lv,
          prevDb.modules.formacoes,
          prevDb.modules.planta,
          prevDb.modules.operacoes
        );
        dirtyKeys = ['stockchef'];
      }

      dbRef.current = nextDb;
      setDb(nextDb);
      for (const k of dirtyKeys) {
        scheduleModuleSave(k);
      }
    },
    [scheduleModuleSave]
  );

  // Module 2 — LV state updater
  const updateLvState = useCallback(
    (updater: (prev: LvModuleState) => LvModuleState) => {
      const prevDb = dbRef.current;
      const nextDb: LojaDatabase = {
        ...prevDb,
        updatedAt: new Date().toISOString(),
        modules: {
          ...prevDb.modules,
          lv: updater(prevDb.modules.lv),
        },
      };
      dbRef.current = nextDb;
      setDb(nextDb);
      scheduleModuleSave('lv');
    },
    [scheduleModuleSave]
  );

  // Module 3 — Formações state updater
  const updateFormacoesState = useCallback(
    (updater: (prev: FormacoesModuleState) => FormacoesModuleState) => {
      const prevDb = dbRef.current;
      const nextDb: LojaDatabase = {
        ...prevDb,
        updatedAt: new Date().toISOString(),
        modules: {
          ...prevDb.modules,
          formacoes: updater(prevDb.modules.formacoes),
        },
      };
      dbRef.current = nextDb;
      setDb(nextDb);
      scheduleModuleSave('formacoes');
    },
    [scheduleModuleSave]
  );

  // Module 4 — Planta state updater
  const updatePlantaState = useCallback(
    (updater: (prev: PlantaModuleState) => PlantaModuleState) => {
      const prevDb = dbRef.current;
      const nextDb: LojaDatabase = {
        ...prevDb,
        updatedAt: new Date().toISOString(),
        modules: {
          ...prevDb.modules,
          planta: updater(prevDb.modules.planta),
        },
      };
      dbRef.current = nextDb;
      setDb(nextDb);
      scheduleModuleSave('planta');
    },
    [scheduleModuleSave]
  );

  // Module 5 — Operações & McEscala state updater
  const updateOperacoesState = useCallback(
    (updater: (prev: OperacoesModuleState) => OperacoesModuleState) => {
      const prevDb = dbRef.current;
      const nextDb: LojaDatabase = {
        ...prevDb,
        updatedAt: new Date().toISOString(),
        modules: {
          ...prevDb.modules,
          operacoes: updater(prevDb.modules.operacoes),
        },
      };
      dbRef.current = nextDb;
      setDb(nextDb);
      scheduleModuleSave('operacoes');
    },
    [scheduleModuleSave]
  );

  const resetAllDemoModules = useCallback(() => {
    if (!import.meta.env.DEV) return;
    const prevDb = dbRef.current;
    const nextDb: LojaDatabase = {
      ...prevDb,
      updatedAt: new Date().toISOString(),
      modules: {
        ...prevDb.modules,
        lv: createInitialLvState(),
        formacoes: createInitialFormacoesState(),
        operacoes: createInitialOperacoesState(),
      },
    };
    dbRef.current = nextDb;
    setDb(nextDb);
    scheduleModuleSave('lv');
    scheduleModuleSave('formacoes');
    scheduleModuleSave('operacoes');
  }, [scheduleModuleSave]);

  return {
    db,
    state,
    activeProfile,
    storageMode: adapter.mode,
    storageLabel: adapter.label,
    saveStatus,
    conflictedModules,
    reloadConflictedModule,
    reloadAllConflicted,
    pendingSyncCount,
    retryPendingSaves,
    theme,
    toggleTheme,
    updateParams,
    addProduct,
    updateProduct,
    deleteProduct,
    addContainer,
    updateContainer,
    deleteContainer,
    addGun,
    updateGun,
    deleteGun,
    addSheet,
    importOcrSheet,
    updateSheetMeta,
    updateSheetValue,
    deleteSheet,
    switchProfile,
    createProfile,
    renameProfile,
    deleteProfile,
    resetActiveProfileToOrigin,
    replaceState,
    lvState: db.modules.lv,
    updateLvState,
    formacoesState: db.modules.formacoes,
    updateFormacoesState,
    plantaState: db.modules.planta,
    updatePlantaState,
    operacoesState: db.modules.operacoes,
    updateOperacoesState,
    resetAllDemoModules,
  };
}
