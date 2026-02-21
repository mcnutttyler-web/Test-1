/**
 * useAudio — Manages audio and haptic feedback for phase transitions.
 *
 * Sound modes:
 *   'voice'  → Text-to-Speech only (expo-speech)
 *   'beep'   → Haptic "beep" only  (expo-haptics)
 *   'both'   → TTS + haptics
 *   'none'   → Silent
 *
 * NOTE: To add real audio beeps, drop a `beep.mp3` file into the `assets/`
 * folder and uncomment the expo-av section below. The haptic fallback works
 * out of the box on any device.
 */

import { useCallback, useRef } from 'react';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { PHASES } from './useTimer';

// ─────────────────────────────────────────────
// Voice prompts per phase
// ─────────────────────────────────────────────

const PHASE_PROMPTS = {
  [PHASES.WARMUP]: 'Warm up. Take it easy.',
  [PHASES.RUN]: 'Run!',
  [PHASES.WALK]: 'Walk. Recover.',
  [PHASES.COOLDOWN]: 'Cool down. Almost done.',
  [PHASES.FINISHED]: 'Workout complete! Great job!',
};

// ─────────────────────────────────────────────
// Haptic patterns per phase
// ─────────────────────────────────────────────

const PHASE_HAPTICS = {
  [PHASES.WARMUP]: Haptics.NotificationFeedbackType.Warning,
  [PHASES.RUN]: Haptics.NotificationFeedbackType.Success,
  [PHASES.WALK]: Haptics.NotificationFeedbackType.Warning,
  [PHASES.COOLDOWN]: Haptics.NotificationFeedbackType.Warning,
  [PHASES.FINISHED]: Haptics.NotificationFeedbackType.Success,
};

// ─────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────

/**
 * @param {string} soundMode — 'voice' | 'beep' | 'both' | 'none'
 */
export function useAudio(soundMode = 'voice') {
  const soundModeRef = useRef(soundMode);
  soundModeRef.current = soundMode;

  /** Play a haptic notification for the given phase */
  const playHaptic = useCallback(async (phase) => {
    try {
      const type = PHASE_HAPTICS[phase] ?? Haptics.NotificationFeedbackType.Success;
      await Haptics.notificationAsync(type);
    } catch {
      // Haptics not supported on this device/simulator — silently ignore
    }
  }, []);

  /** Speak the phase prompt via TTS */
  const speakPhase = useCallback((phase) => {
    const text = PHASE_PROMPTS[phase];
    if (!text) return;
    try {
      Speech.stop();
      Speech.speak(text, {
        rate: 0.9,
        pitch: 1.05,
        language: 'en-US',
      });
    } catch {
      // TTS not available — silently ignore
    }
  }, []);

  /**
   * Trigger the appropriate feedback for a phase transition.
   * Called by ActiveTimerScreen whenever onPhaseChange fires.
   */
  const triggerFeedback = useCallback((phase) => {
    if (phase === PHASES.IDLE) return;

    const mode = soundModeRef.current;

    if (mode === 'voice' || mode === 'both') {
      speakPhase(phase);
    }
    if (mode === 'beep' || mode === 'both') {
      playHaptic(phase);
    }
    if (mode === 'none') {
      // Pure silent mode — still do a very light haptic so the user
      // feels the transition (impact, not notification type)
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, [speakPhase, playHaptic]);

  /** Stop any in-progress TTS */
  const stopSpeech = useCallback(() => {
    try { Speech.stop(); } catch {}
  }, []);

  return { triggerFeedback, stopSpeech, playHaptic, speakPhase };
}
