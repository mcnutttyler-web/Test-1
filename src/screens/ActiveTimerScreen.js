/**
 * ActiveTimerScreen — the main workout display.
 *
 * Features:
 *   • Full-screen coloured background that animates between phases
 *   • Large MM:SS countdown via TimerDisplay
 *   • Phase label + next-phase preview (PhaseIndicator)
 *   • Round counter (RoundCounter)
 *   • Pause / Resume / Skip / Restart controls
 *   • Audio + haptic feedback on every phase transition (useAudio)
 *   • Screen stays awake (expo-keep-awake)
 *   • Background notification scheduling (expo-notifications)
 *   • Navigates to Completion on finish
 */

import React, { useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  AppState,
  Alert,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKeepAwake } from 'expo-keep-awake';

import { useTimer, PHASES, buildSchedule } from '../hooks/useTimer';
import { useAudio } from '../hooks/useAudio';
import { PHASE_COLORS, PHASE_DARK_COLORS, UI } from '../constants/colors';
import {
  requestNotificationPermissions,
  schedulePhaseNotifications,
  cancelAllNotifications,
} from '../utils/notifications';

import TimerDisplay from '../components/TimerDisplay';
import PhaseIndicator from '../components/PhaseIndicator';
import RoundCounter from '../components/RoundCounter';

const { width: SCREEN_W } = Dimensions.get('window');

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────

export default function ActiveTimerScreen({ navigation, route }) {
  const workout = route.params?.workout;
  // Keep screen awake while timer is running
  useKeepAwake();

  // ── Background colour animation ─────────────────────────────────────────
  const bgAnim = useRef(new Animated.Value(0)).current;
  const prevPhaseRef = useRef(PHASES.IDLE);
  const prevColorRef = useRef(PHASE_COLORS.idle);
  const nextColorRef = useRef(PHASE_COLORS.idle);

  function animateToPhaseColor(phase) {
    const toColor = PHASE_COLORS[phase] ?? PHASE_COLORS.idle;
    prevColorRef.current = nextColorRef.current;
    nextColorRef.current = toColor;
    bgAnim.setValue(0);
    Animated.timing(bgAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }

  // ── Compute next-phase info for the "Next:" indicator ──────────────────
  const scheduleRef = useRef([]);

  // ── Audio ───────────────────────────────────────────────────────────────
  const { triggerFeedback, stopSpeech } = useAudio(workout?.soundMode ?? 'voice');

  // ── Phase-change callback ───────────────────────────────────────────────
  const handlePhaseChange = useCallback((phase, round) => {
    animateToPhaseColor(phase);
    triggerFeedback(phase);
    prevPhaseRef.current = phase;
  }, [triggerFeedback]);

  // ── Complete callback ───────────────────────────────────────────────────
  const handleComplete = useCallback((totalElapsed) => {
    stopSpeech();
    cancelAllNotifications().catch(() => {});
    navigation.replace('Completion', {
      workout,
      totalElapsed,
      roundsCompleted: workout?.infinite ? '∞' : workout?.rounds,
    });
  }, [navigation, workout, stopSpeech]);

  // ── Timer hook ──────────────────────────────────────────────────────────
  const timer = useTimer(workout, handlePhaseChange, handleComplete);

  // Start immediately on mount
  useEffect(() => {
    if (workout) {
      scheduleRef.current = buildSchedule(workout);
      timer.start();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Notification permissions (best-effort) ──────────────────────────────
  useEffect(() => {
    requestNotificationPermissions().catch(() => {});
  }, []);

  // ── AppState: background → schedule notifications ───────────────────────
  const appStateRef = useRef(AppState.currentState);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (
        appStateRef.current === 'active' &&
        nextState.match(/inactive|background/)
      ) {
        // App going to background — schedule transition notifications
        if (timer.isRunning && !timer.isPaused) {
          const info = timer.getTimingInfo();
          schedulePhaseNotifications(
            info.schedule,
            info.workoutStartTime,
            info.totalPausedMs
          ).catch(() => {});
        }
      } else if (nextState === 'active') {
        // App returning — cancel stale notifications
        cancelAllNotifications().catch(() => {});
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [timer]);

  // ── Derived values ──────────────────────────────────────────────────────
  const currentIdx = scheduleRef.current.findIndex(
    (e) => e.phase === timer.phase && e.round === timer.currentRound
  );
  const nextEntry = currentIdx >= 0 ? scheduleRef.current[currentIdx + 1] : null;

  // ── Interpolated background color ───────────────────────────────────────
  const bgColor = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [prevColorRef.current, nextColorRef.current],
  });

  // ── Handlers ────────────────────────────────────────────────────────────
  function handlePauseResume() {
    if (timer.isPaused) {
      timer.resume();
    } else {
      timer.pause();
    }
  }

  function handleRestart() {
    Alert.alert('Restart Workout', 'Reset and start from the beginning?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Restart',
        onPress: () => {
          cancelAllNotifications().catch(() => {});
          timer.restart();
          setTimeout(() => timer.start(), 50);
        },
      },
    ]);
  }

  function handleQuit() {
    Alert.alert('Quit Workout', 'End this workout and go back?', [
      { text: 'Keep Going', style: 'cancel' },
      {
        text: 'Quit',
        style: 'destructive',
        onPress: () => {
          stopSpeech();
          cancelAllNotifications().catch(() => {});
          timer.restart();
          navigation.goBack();
        },
      },
    ]);
  }

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <Animated.View style={[styles.root, { backgroundColor: bgColor }]}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* ── Top bar ─────────────────────────────────── */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={handleQuit} hitSlop={12}>
            <Text style={styles.quitText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.workoutName} numberOfLines={1}>
            {workout?.name ?? 'Workout'}
          </Text>
          <View style={{ width: 36 }} />
        </View>

        {/* ── Phase + Round info ──────────────────────── */}
        <View style={styles.phaseArea}>
          <PhaseIndicator
            phase={timer.phase}
            nextPhase={nextEntry?.phase}
            nextRound={nextEntry?.round}
            totalRounds={timer.totalRounds}
          />
        </View>

        {/* ── Big countdown ───────────────────────────── */}
        <View style={styles.timerArea}>
          <TimerDisplay seconds={timer.remaining} phase={timer.phase} />
          {timer.isPaused && (
            <View style={styles.pauseBadge}>
              <Text style={styles.pauseText}>PAUSED</Text>
            </View>
          )}
        </View>

        {/* ── Round counter ───────────────────────────── */}
        <View style={styles.roundArea}>
          <RoundCounter
            current={timer.currentRound}
            total={timer.totalRounds}
            phase={timer.phase}
          />
        </View>

        {/* ── Controls ────────────────────────────────── */}
        <View style={styles.controls}>
          {/* Restart */}
          <ControlButton label="↺" sublabel="Restart" onPress={handleRestart} />

          {/* Pause / Resume — primary large button */}
          <TouchableOpacity
            style={styles.pauseBtn}
            onPress={handlePauseResume}
            activeOpacity={0.8}
          >
            <Text style={styles.pauseBtnIcon}>{timer.isPaused ? '▶' : '⏸'}</Text>
            <Text style={styles.pauseBtnLabel}>{timer.isPaused ? 'Resume' : 'Pause'}</Text>
          </TouchableOpacity>

          {/* Skip */}
          <ControlButton label="⏭" sublabel="Skip" onPress={timer.skip} />
        </View>

        {/* ── Elapsed total ────────────────────────────── */}
        <Text style={styles.elapsed}>
          Total: {formatTime(timer.totalElapsed)}
        </Text>

      </SafeAreaView>
    </Animated.View>
  );
}

// ─────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────

function ControlButton({ label, sublabel, onPress }) {
  return (
    <TouchableOpacity style={styles.controlBtn} onPress={onPress} activeOpacity={0.7}>
      <Text style={styles.controlBtnIcon}>{label}</Text>
      <Text style={styles.controlBtnLabel}>{sublabel}</Text>
    </TouchableOpacity>
  );
}

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ─────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safe: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
  },

  // Top bar
  topBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 6,
  },
  quitText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 22,
    fontWeight: '400',
  },
  workoutName: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 15,
    fontWeight: '600',
    maxWidth: SCREEN_W * 0.55,
    textAlign: 'center',
  },

  // Phase area
  phaseArea: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 12,
  },

  // Timer area
  timerArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pauseBadge: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  pauseText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 3,
  },

  // Round counter
  roundArea: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: 8,
  },

  // Controls
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  pauseBtn: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  pauseBtnIcon: {
    color: '#FFFFFF',
    fontSize: 28,
  },
  pauseBtnLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  controlBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  controlBtnIcon: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 22,
  },
  controlBtnLabel: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.5,
  },

  // Elapsed footer
  elapsed: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    fontWeight: '500',
    paddingBottom: 4,
    fontVariant: ['tabular-nums'],
  },
});
