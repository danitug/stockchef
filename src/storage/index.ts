import { StorageMode } from '../types';
import { createSupabaseAdapter } from './supabaseAdapter';
import { StorageAdapter } from './types';

export type { StorageAdapter } from './types';

export function resolveStorageMode(): StorageMode {
  return 'supabase';
}

export function createStorageAdapter(): StorageAdapter {
  return createSupabaseAdapter();
}
