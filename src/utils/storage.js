/**
 * Persistent storage helpers using AsyncStorage.
 * Stores user-saved workout presets and run history.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  SAVED_PRESETS: '@interval_runner/saved_presets',
  HISTORY: '@interval_runner/history',
};

// ─────────────────────────────────────────────
// Saved Presets
// ─────────────────────────────────────────────

/** Retrieve all user-saved workout presets */
export async function getSavedPresets() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SAVED_PRESETS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** Save (or update) a workout preset. Pass a preset with an `id` to update. */
export async function savePreset(preset) {
  const presets = await getSavedPresets();
  const id = preset.id ?? String(Date.now());
  const idx = presets.findIndex((p) => p.id === id);

  const updated = { ...preset, id };
  if (idx >= 0) {
    presets[idx] = updated;
  } else {
    presets.unshift(updated);
  }

  await AsyncStorage.setItem(KEYS.SAVED_PRESETS, JSON.stringify(presets));
  return updated;
}

/** Delete a saved preset by id */
export async function deletePreset(id) {
  const presets = await getSavedPresets();
  await AsyncStorage.setItem(
    KEYS.SAVED_PRESETS,
    JSON.stringify(presets.filter((p) => p.id !== id))
  );
}

// ─────────────────────────────────────────────
// Run History
// ─────────────────────────────────────────────

/** Retrieve run history (most recent first) */
export async function getHistory() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Add a completed run to history.
 * @param {object} entry - { workoutName, totalElapsed (s), roundsCompleted, workout }
 */
export async function addHistoryEntry(entry) {
  const history = await getHistory();
  const newEntry = {
    ...entry,
    id: String(Date.now()),
    date: new Date().toISOString(),
  };
  history.unshift(newEntry);

  // Cap history at 200 entries to avoid unbounded storage growth
  if (history.length > 200) {
    history.splice(200);
  }

  await AsyncStorage.setItem(KEYS.HISTORY, JSON.stringify(history));
  return newEntry;
}

/** Delete a single history entry by id */
export async function deleteHistoryEntry(id) {
  const history = await getHistory();
  await AsyncStorage.setItem(
    KEYS.HISTORY,
    JSON.stringify(history.filter((h) => h.id !== id))
  );
}

/** Clear all history */
export async function clearHistory() {
  await AsyncStorage.removeItem(KEYS.HISTORY);
}

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

/** Format seconds as MM:SS or H:MM:SS */
export function formatDuration(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Format an ISO date string for display */
export function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
