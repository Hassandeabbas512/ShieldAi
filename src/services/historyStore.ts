/**
 * On-device history of checks.
 *
 * Every finished check is saved on the phone (AsyncStorage). Nothing is sent
 * to a server. Home, History, Analytics and the Result screen read from here,
 * so the app only ever shows the user's real checks.
 *
 * All storage calls are wrapped: if storage fails, the app keeps working with
 * an in-memory list for the current session.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AnalysisResult, InputType } from '../mocks/analysisResult';

const STORAGE_KEY = 'shieldai.history.v1';
const MAX_ITEMS = 200;

export interface HistoryEntry extends AnalysisResult {
  /** The text that was checked, when available. */
  content?: string;
}

let cache: HistoryEntry[] | null = null;

function normaliseInputType(value: string | undefined): InputType {
  if (value === 'image') return 'screenshot';
  if (value === 'text' || value === 'screenshot' || value === 'audio' || value === 'url') return value;
  return 'text';
}

/** Loads history (newest first). Safe to call often; reads storage once. */
export async function loadHistory(): Promise<HistoryEntry[]> {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    cache = Array.isArray(parsed) ? parsed : [];
  } catch {
    cache = [];
  }
  return cache;
}

/** The already-loaded history, or [] if not loaded yet. */
export function getHistorySync(): HistoryEntry[] {
  return cache ?? [];
}

/** Finds one saved check by id (after history has been loaded). */
export function findInHistory(id: string): HistoryEntry | undefined {
  return (cache ?? []).find((item) => item.id === id);
}

/** Saves a finished check at the top of the history. Never throws. */
export async function addToHistory(
  result: AnalysisResult,
  inputType: string | undefined,
  content?: string,
): Promise<void> {
  try {
    const list = await loadHistory();
    const entry: HistoryEntry = {
      ...result,
      id: result.id || `local-${Date.now()}`,
      timestamp: result.timestamp || new Date().toISOString(),
      inputType: normaliseInputType(inputType ?? result.inputType),
      content: content || undefined,
    };
    cache = [entry, ...list.filter((i) => i.id !== entry.id)].slice(0, MAX_ITEMS);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Storage unavailable: the in-memory cache still has the entry.
  }
}

/** Deletes all saved checks. */
export async function clearHistory(): Promise<void> {
  cache = [];
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
