import type { AppData } from '../types';
import { seed } from './seed';
import { parseAppData } from './validate';

export const STORAGE_KEY = 'workout-timer';

export type LoadResult =
  | { ok: true; data: AppData }
  | { ok: false; error: string; raw: string };

/** Loads stored data. Invalid data is reported and left untouched. */
export function loadAppData(storage: Pick<Storage, 'getItem'>): LoadResult {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return { ok: true, data: seed };
  const result = parseAppData(raw);
  return result.ok ? result : { ok: false, error: result.error, raw };
}

export function saveAppData(storage: Pick<Storage, 'setItem'>, data: AppData): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(data));
}
