import { AppModuleKey, LojaDatabase, StorageMode } from '../types';

export const MODULE_KEYS: readonly AppModuleKey[] = [
  'stockchef',
  'lv',
  'formacoes',
  'planta',
  'operacoes',
];

export type ModuleVersions = Record<AppModuleKey, string | null>;

export interface LoadModulesResult {
  db: LojaDatabase;
  versions: ModuleVersions;
}

export interface LoadModuleResult<K extends AppModuleKey> {
  data: LojaDatabase['modules'][K];
  updatedAt: string;
  lojaNome?: string;
}

export type SaveModuleResult =
  | { status: 'saved'; updatedAt: string }
  | { status: 'conflict' };

export interface StorageAdapter {
  readonly mode: StorageMode;
  readonly label: string;
  readonly isCloud: boolean;
  readonly lojaKey: string;
  loadAll(): Promise<LoadModulesResult | null>;
  loadModule<K extends AppModuleKey>(
    moduleKey: K
  ): Promise<LoadModuleResult<K> | null>;
  saveModule<K extends AppModuleKey>(
    moduleKey: K,
    payload: LojaDatabase['modules'][K],
    lojaNome: string,
    expectedUpdatedAt: string | null
  ): Promise<SaveModuleResult>;
}
