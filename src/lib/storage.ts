import { AppState } from "../types";

export const STORAGE_KEY = "deutsch_ai_state_v1";
export const CURRENT_SCHEMA_VERSION = 1;

export interface StorageAdapter {
  load(): AppState | null;
  save(state: AppState): boolean;
  clear(): void;
}

export const localStorageAdapter: StorageAdapter = {
  load(): AppState | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AppState;
      if (!parsed || typeof parsed !== "object" || !parsed.profile || !Array.isArray(parsed.contents)) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  },

  save(state: AppState): boolean {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  },

  clear(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  },
};

export function estimateStorageUsageKB(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) || "";
    return Number((new Blob([raw]).size / 1024).toFixed(1));
  } catch {
    return 0;
  }
}

export function exportStateAsJson(state: AppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `deutsch-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function validateImportedState(raw: string): AppState {
  const parsed = JSON.parse(raw) as AppState;
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Backup file is not a valid JSON object.");
  }
  if (!parsed.profile || !Array.isArray(parsed.contents) || !Array.isArray(parsed.vocabulary)) {
    throw new Error("Backup file is missing required Deutsch AI learner data.");
  }
  return parsed;
}
