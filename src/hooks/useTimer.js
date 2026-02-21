/**
 * useTimer — Core interval-workout timer hook.
 *
 * Architecture:
 *   • buildSchedule() converts a workout config into a flat ordered array of
 *     phase entries, each with startOffset/endOffset in ms from workout start.
 *   • useTimer() manages all timing state via Date.now() wall-clock timestamps
 *     so the countdown never drifts, regardless of JS-thread jank.
 *   • Pause/resume is handled by accumulating pause time in totalPausedMsRef;
 *     the "adjusted elapsed" = Date.now() − workoutStart − totalPausedMs.
 *   • A setInterval (100 ms) drives UI updates; the actual phase-transition
 *     logic compares adjustedElapsed against schedule offsets rather than
 *     trusting the interval cadence.
 */

import { useState, useEffect, useRef, useCallback } from 'react';

// ─────────────────────────────────────────────
// Phase constants
// ─────────────────────────────────────────────

export const PHASES = {
  IDLE: 'idle',
  WARMUP: 'warmup',
  RUN: 'run',
  WALK: 'walk',
  COOLDOWN: 'cooldown',
  FINISHED: 'finished',
};

// ─────────────────────────────────────────────
// Schedule builder
// ─────────────────────────────────────────────

/** Convert a {minutes, seconds} object to milliseconds */
const toMs = (d) => ((d?.minutes ?? 0) * 60 + (d?.seconds ?? 0)) * 1000;

/**
 * Build an ordered schedule of phase entries for a workout.
 * Each entry: { phase, round, startOffset, endOffset, durationMs }
 * All offsets are in milliseconds from workout start.
 */
export function buildSchedule(workout) {
  const schedule = [];
  let offset = 0;

  const warmupMs = toMs(workout.warmupDuration);
  const runMs = toMs(workout.runDuration);
  const walkMs = toMs(workout.walkDuration);
  const cooldownMs = toMs(workout.cooldownDuration);
  // Cap infinite workouts at 999 rounds for scheduling purposes
  const rounds = workout.infinite ? 999 : Math.max(1, workout.rounds ?? 1);

  if (warmupMs > 0) {
    schedule.push({
      phase: PHASES.WARMUP,
      round: 0,
      startOffset: offset,
      endOffset: offset + warmupMs,
      durationMs: warmupMs,
    });
    offset += warmupMs;
  }

  for (let i = 0; i < rounds; i++) {
    if (runMs > 0) {
      schedule.push({
        phase: PHASES.RUN,
        round: i + 1,
        startOffset: offset,
        endOffset: offset + runMs,
        durationMs: runMs,
      });
      offset += runMs;
    }
    if (walkMs > 0) {
      schedule.push({
        phase: PHASES.WALK,
        round: i + 1,
        startOffset: offset,
        endOffset: offset + walkMs,
        durationMs: walkMs,
      });
      offset += walkMs;
    }
  }

  if (cooldownMs > 0) {
    schedule.push({
      phase: PHASES.COOLDOWN,
      round: rounds,
      startOffset: offset,
      endOffset: offset + cooldownMs,
      durationMs: cooldownMs,
    });
    offset += cooldownMs;
  }

  // Sentinel entry — signals workout end
  schedule.push({
    phase: PHASES.FINISHED,
    round: rounds,
    startOffset: offset,
    endOffset: offset,
    durationMs: 0,
  });

  return schedule;
}

// ─────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────

/**
 * @param {object} workout      — Workout config object (or null)
 * @param {function} onPhaseChange — Called with (phase, round) on every transition
 * @param {function} onComplete    — Called with (totalElapsedSeconds) on finish
 */
export function useTimer(workout, onPhaseChange, onComplete) {
  // ── Visible state ──────────────────────────────────────────────────────────
  const [phase, setPhase] = useState(PHASES.IDLE);
  const [currentRound, setCurrentRound] = useState(0);
  const [remaining, setRemaining] = useState(0);       // seconds
  const [totalElapsed, setTotalElapsed] = useState(0); // seconds
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // ── Timing refs (survive re-renders, don't trigger re-renders) ─────────────
  const workoutStartRef = useRef(null);   // Date.now() when workout started
  const totalPausedMsRef = useRef(0);     // cumulative paused ms
  const pauseStartRef = useRef(null);     // Date.now() when current pause started
  const scheduleRef = useRef([]);
  const currentIdxRef = useRef(-1);
  const lastAnnouncedIdxRef = useRef(-1); // prevent duplicate callbacks
  const intervalRef = useRef(null);

  // Stable callback refs so tick doesn't need to be recreated on every render
  const onPhaseChangeRef = useRef(onPhaseChange);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onPhaseChangeRef.current = onPhaseChange; }, [onPhaseChange]);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  // ── Core tick (runs every 100 ms) ─────────────────────────────────────────
  const tickRef = useRef(null);

  const tick = useCallback(() => {
    const schedule = scheduleRef.current;
    if (!schedule.length || currentIdxRef.current < 0 || !workoutStartRef.current) return;

    const elapsed = Date.now() - workoutStartRef.current - totalPausedMsRef.current;
    let idx = currentIdxRef.current;

    // Advance through any phases that have already ended
    while (idx < schedule.length - 1 && elapsed >= schedule[idx].endOffset) {
      idx++;
      currentIdxRef.current = idx;
    }

    const entry = schedule[idx];
    if (!entry) return;

    // Fire phase-change callback exactly once per entry
    if (idx > lastAnnouncedIdxRef.current) {
      lastAnnouncedIdxRef.current = idx;
      setPhase(entry.phase);
      setCurrentRound(entry.round);
      onPhaseChangeRef.current?.(entry.phase, entry.round);

      if (entry.phase === PHASES.FINISHED) {
        const totalSecs = Math.floor(elapsed / 1000);
        setIsRunning(false);
        clearInterval(intervalRef.current);
        onCompleteRef.current?.(totalSecs);
        return;
      }
    }

    if (entry.phase === PHASES.FINISHED) return;

    // Update countdown and elapsed
    const rem = Math.max(0, (entry.endOffset - elapsed) / 1000);
    setRemaining(rem);
    setTotalElapsed(Math.floor(elapsed / 1000));
  }, []); // empty deps — everything accessed via refs

  // Keep tickRef current so the interval always calls the latest version
  useEffect(() => { tickRef.current = tick; });

  // ── Interval management ────────────────────────────────────────────────────
  useEffect(() => {
    if (isRunning && !isPaused) {
      intervalRef.current = setInterval(() => tickRef.current?.(), 100);
      return () => clearInterval(intervalRef.current);
    }
    clearInterval(intervalRef.current);
    return () => clearInterval(intervalRef.current);
  }, [isRunning, isPaused]);

  // ── Public controls ────────────────────────────────────────────────────────

  const start = useCallback(() => {
    if (!workout) return;

    const schedule = buildSchedule(workout);
    scheduleRef.current = schedule;
    workoutStartRef.current = Date.now();
    totalPausedMsRef.current = 0;
    currentIdxRef.current = 0;
    lastAnnouncedIdxRef.current = -1;

    const first = schedule[0];
    setPhase(first.phase);
    setCurrentRound(first.round);
    setRemaining(first.durationMs / 1000);
    setTotalElapsed(0);
    setIsRunning(true);
    setIsPaused(false);
    onPhaseChangeRef.current?.(first.phase, first.round);
    lastAnnouncedIdxRef.current = 0;
  }, [workout]);

  const pause = useCallback(() => {
    if (!isRunning || isPaused) return;
    pauseStartRef.current = Date.now();
    setIsPaused(true);
  }, [isRunning, isPaused]);

  const resume = useCallback(() => {
    if (!isRunning || !isPaused || !pauseStartRef.current) return;
    totalPausedMsRef.current += Date.now() - pauseStartRef.current;
    pauseStartRef.current = null;
    setIsPaused(false);
  }, [isRunning, isPaused]);

  /** Skip immediately to the start of the next phase */
  const skip = useCallback(() => {
    if (!isRunning) return;
    const schedule = scheduleRef.current;
    const nextIdx = currentIdxRef.current + 1;
    if (nextIdx >= schedule.length) return;

    // Compute where we are, then jump forward so adjustedElapsed = nextEntry.startOffset
    const elapsed = Date.now() - workoutStartRef.current - totalPausedMsRef.current;
    const jumpMs = schedule[nextIdx].startOffset - elapsed;
    // Subtract jumpMs from totalPausedMs so the elapsed appears larger
    totalPausedMsRef.current -= jumpMs;
    currentIdxRef.current = nextIdx;
    lastAnnouncedIdxRef.current = nextIdx - 1; // force re-announcement
    tickRef.current?.();
  }, [isRunning]);

  /** Reset timer to idle state */
  const restart = useCallback(() => {
    clearInterval(intervalRef.current);
    workoutStartRef.current = null;
    totalPausedMsRef.current = 0;
    pauseStartRef.current = null;
    currentIdxRef.current = -1;
    lastAnnouncedIdxRef.current = -1;
    setPhase(PHASES.IDLE);
    setCurrentRound(0);
    setRemaining(0);
    setTotalElapsed(0);
    setIsRunning(false);
    setIsPaused(false);
  }, []);

  /**
   * Returns timing info needed to schedule background notifications.
   * Call this right before the app goes to the background.
   */
  const getTimingInfo = useCallback(() => ({
    schedule: scheduleRef.current,
    workoutStartTime: workoutStartRef.current,
    totalPausedMs: totalPausedMsRef.current + (isPaused && pauseStartRef.current
      ? Date.now() - pauseStartRef.current
      : 0),
  }), [isPaused]);

  return {
    // State
    phase,
    currentRound,
    totalRounds: workout?.infinite ? '∞' : (workout?.rounds ?? 0),
    remaining,
    totalElapsed,
    isRunning,
    isPaused,
    // Controls
    start,
    pause,
    resume,
    skip,
    restart,
    getTimingInfo,
  };
}
