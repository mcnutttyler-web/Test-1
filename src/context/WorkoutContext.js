/**
 * WorkoutContext — global state for saved presets and run history.
 *
 * Provides:
 *   savedPresets  — user-saved workouts
 *   history       — completed run history
 *   savePreset()  — persist a preset
 *   deletePreset()
 *   addHistory()  — record a completed run
 *   deleteHistory()
 *   clearHistory()
 *   refreshAll()  — reload from storage
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import {
  getSavedPresets,
  savePreset as storageSavePreset,
  deletePreset as storageDeletePreset,
  getHistory,
  addHistoryEntry,
  deleteHistoryEntry,
  clearHistory as storageClearHistory,
} from '../utils/storage';

const WorkoutContext = createContext(null);

export function WorkoutProvider({ children }) {
  const [savedPresets, setSavedPresets] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshAll = useCallback(async () => {
    const [presets, hist] = await Promise.all([getSavedPresets(), getHistory()]);
    setSavedPresets(presets);
    setHistory(hist);
  }, []);

  // Load on mount
  useEffect(() => {
    refreshAll().finally(() => setLoading(false));
  }, [refreshAll]);

  const savePreset = useCallback(async (preset) => {
    const saved = await storageSavePreset(preset);
    setSavedPresets(await getSavedPresets());
    return saved;
  }, []);

  const deletePreset = useCallback(async (id) => {
    await storageDeletePreset(id);
    setSavedPresets((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const addHistory = useCallback(async (entry) => {
    const saved = await addHistoryEntry(entry);
    setHistory((prev) => [saved, ...prev].slice(0, 200));
    return saved;
  }, []);

  const deleteHistory = useCallback(async (id) => {
    await deleteHistoryEntry(id);
    setHistory((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const clearHistory = useCallback(async () => {
    await storageClearHistory();
    setHistory([]);
  }, []);

  return (
    <WorkoutContext.Provider
      value={{
        savedPresets,
        history,
        loading,
        savePreset,
        deletePreset,
        addHistory,
        deleteHistory,
        clearHistory,
        refreshAll,
      }}
    >
      {children}
    </WorkoutContext.Provider>
  );
}

/** Access the workout context — must be used inside WorkoutProvider */
export function useWorkout() {
  const ctx = useContext(WorkoutContext);
  if (!ctx) throw new Error('useWorkout must be used within a WorkoutProvider');
  return ctx;
}
