/**
 * WorkoutSetupScreen — configure a workout before starting it.
 *
 * Receives an optional `workout` route param to pre-populate fields.
 * Users can:
 *   • Name the workout
 *   • Set run / walk / warmup / cooldown durations
 *   • Choose round count (1–50) or toggle infinite
 *   • Pick sound mode (voice / beep / both / none)
 *   • Save as a new preset or just start immediately
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';

import { useWorkout } from '../context/WorkoutContext';
import { UI, PHASE_COLORS } from '../constants/colors';
import DurationPicker from '../components/DurationPicker';

// ─────────────────────────────────────────────
// Sound-mode options
// ─────────────────────────────────────────────

const SOUND_MODES = [
  { id: 'voice', label: '🗣 Voice', description: 'TTS prompts' },
  { id: 'beep', label: '📳 Haptic', description: 'Vibration only' },
  { id: 'both', label: '🔊 Both', description: 'Voice + haptic' },
  { id: 'none', label: '🔇 Silent', description: 'No feedback' },
];

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────

export default function WorkoutSetupScreen({ navigation, route }) {
  const initial = route.params?.workout ?? {};
  const { savePreset } = useWorkout();

  const [name, setName] = useState(initial.name ?? 'My Workout');
  const [runDuration, setRunDuration] = useState(
    initial.runDuration ?? { minutes: 1, seconds: 0 }
  );
  const [walkDuration, setWalkDuration] = useState(
    initial.walkDuration ?? { minutes: 1, seconds: 0 }
  );
  const [warmupDuration, setWarmupDuration] = useState(
    initial.warmupDuration ?? { minutes: 0, seconds: 0 }
  );
  const [cooldownDuration, setCooldownDuration] = useState(
    initial.cooldownDuration ?? { minutes: 0, seconds: 0 }
  );
  const [rounds, setRounds] = useState(initial.rounds ?? 5);
  const [infinite, setInfinite] = useState(initial.infinite ?? false);
  const [soundMode, setSoundMode] = useState(initial.soundMode ?? 'voice');

  // ── Validation ──────────────────────────────────────────────────────────

  function validate() {
    const runSecs = runDuration.minutes * 60 + runDuration.seconds;
    const walkSecs = walkDuration.minutes * 60 + walkDuration.seconds;
    if (runSecs === 0 && walkSecs === 0) {
      Alert.alert('Invalid Workout', 'Set a duration for at least one of Run or Walk.');
      return false;
    }
    if (!name.trim()) {
      Alert.alert('Invalid Workout', 'Please give your workout a name.');
      return false;
    }
    return true;
  }

  // ── Build workout object ────────────────────────────────────────────────

  function buildWorkout() {
    return {
      name: name.trim(),
      emoji: initial.emoji ?? '🏃',
      runDuration,
      walkDuration,
      warmupDuration,
      cooldownDuration,
      rounds,
      infinite,
      soundMode,
    };
  }

  // ── Actions ─────────────────────────────────────────────────────────────

  const handleStart = useCallback(() => {
    if (!validate()) return;
    navigation.navigate('ActiveTimer', { workout: buildWorkout() });
  }, [navigation, name, runDuration, walkDuration, warmupDuration, cooldownDuration, rounds, infinite, soundMode]);

  const handleSaveAndStart = useCallback(async () => {
    if (!validate()) return;
    const workout = buildWorkout();
    const saved = await savePreset(workout);
    navigation.navigate('ActiveTimer', { workout: { ...saved } });
  }, [savePreset, navigation, name, runDuration, walkDuration, warmupDuration, cooldownDuration, rounds, infinite, soundMode]);

  // ── Rounds stepper ──────────────────────────────────────────────────────

  function changeRounds(delta) {
    setRounds((r) => Math.min(50, Math.max(1, r + delta)));
  }

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={styles.backBtn}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.screenTitle}>Configure Workout</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Workout name ─────────────────────────────── */}
        <FormSection title="Workout Name">
          <TextInput
            style={styles.nameInput}
            value={name}
            onChangeText={setName}
            placeholder="e.g. 5x Run/Walk"
            placeholderTextColor={UI.textMuted}
            maxLength={40}
            returnKeyType="done"
          />
        </FormSection>

        {/* ── Intervals ────────────────────────────────── */}
        <FormSection title="Intervals">
          <DurationPicker
            label="Run Duration"
            value={runDuration}
            onChange={setRunDuration}
          />
          <DurationPicker
            label="Walk Duration"
            value={walkDuration}
            onChange={setWalkDuration}
          />
        </FormSection>

        {/* ── Warmup / Cooldown ────────────────────────── */}
        <FormSection title="Warmup & Cool Down (optional)">
          <DurationPicker
            label="Warmup"
            value={warmupDuration}
            onChange={setWarmupDuration}
            optional
          />
          <DurationPicker
            label="Cool Down"
            value={cooldownDuration}
            onChange={setCooldownDuration}
            optional
          />
        </FormSection>

        {/* ── Rounds ───────────────────────────────────── */}
        <FormSection title="Rounds">
          <View style={styles.roundsRow}>
            <View style={styles.roundsCounter}>
              <TouchableOpacity
                onPress={() => changeRounds(-1)}
                disabled={infinite}
                style={[styles.roundBtn, infinite && styles.roundBtnDisabled]}
              >
                <Text style={styles.roundBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={[styles.roundValue, infinite && styles.roundValueMuted]}>
                {infinite ? '∞' : rounds}
              </Text>
              <TouchableOpacity
                onPress={() => changeRounds(1)}
                disabled={infinite}
                style={[styles.roundBtn, infinite && styles.roundBtnDisabled]}
              >
                <Text style={styles.roundBtnText}>＋</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.infiniteRow}>
              <Text style={styles.infiniteLabel}>Infinite repeat</Text>
              <Switch
                value={infinite}
                onValueChange={setInfinite}
                trackColor={{ false: UI.buttonDisabled, true: UI.accent }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>
        </FormSection>

        {/* ── Sound Mode ───────────────────────────────── */}
        <FormSection title="Audio Feedback">
          <View style={styles.soundModes}>
            {SOUND_MODES.map((mode) => (
              <TouchableOpacity
                key={mode.id}
                style={[
                  styles.soundBtn,
                  soundMode === mode.id && styles.soundBtnActive,
                ]}
                onPress={() => setSoundMode(mode.id)}
              >
                <Text style={styles.soundBtnEmoji}>{mode.label.split(' ')[0]}</Text>
                <Text
                  style={[
                    styles.soundBtnLabel,
                    soundMode === mode.id && styles.soundBtnLabelActive,
                  ]}
                >
                  {mode.label.split(' ').slice(1).join(' ')}
                </Text>
                <Text style={styles.soundBtnDesc}>{mode.description}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </FormSection>

        {/* ── Action buttons ───────────────────────────── */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.startBtn} onPress={handleStart} activeOpacity={0.85}>
            <Text style={styles.startBtnText}>▶  Start Workout</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveAndStart} activeOpacity={0.8}>
            <Text style={styles.saveBtnText}>💾  Save & Start</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Section wrapper ──────────────────────────────────────────────────────────

function FormSection({ title, children }) {
  return (
    <View style={styles.formSection}>
      <Text style={styles.formSectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: UI.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: UI.cardBorder,
  },
  backBtn: {
    color: UI.accent,
    fontSize: 17,
    fontWeight: '500',
  },
  screenTitle: {
    color: UI.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 20 },

  // Form sections
  formSection: {
    marginBottom: 28,
  },
  formSectionTitle: {
    color: UI.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 12,
  },

  // Name input
  nameInput: {
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: UI.textPrimary,
    fontSize: 17,
    fontWeight: '600',
  },

  // Rounds
  roundsRow: {
    backgroundColor: UI.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    padding: 16,
    gap: 16,
  },
  roundsCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  roundBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: UI.buttonActive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundBtnDisabled: {
    opacity: 0.3,
  },
  roundBtnText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '300',
  },
  roundValue: {
    color: '#FFFFFF',
    fontSize: 48,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    minWidth: 80,
    textAlign: 'center',
  },
  roundValueMuted: {
    color: UI.textMuted,
  },
  infiniteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infiniteLabel: {
    color: UI.textSecondary,
    fontSize: 15,
    fontWeight: '500',
  },

  // Sound modes
  soundModes: {
    flexDirection: 'row',
    gap: 8,
  },
  soundBtn: {
    flex: 1,
    backgroundColor: UI.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    padding: 10,
    alignItems: 'center',
    gap: 4,
  },
  soundBtnActive: {
    borderColor: UI.accent,
    backgroundColor: `${UI.accent}20`,
  },
  soundBtnEmoji: {
    fontSize: 20,
  },
  soundBtnLabel: {
    color: UI.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  soundBtnLabelActive: {
    color: UI.accent,
  },
  soundBtnDesc: {
    color: UI.textMuted,
    fontSize: 9,
    textAlign: 'center',
  },

  // Action buttons
  actions: {
    gap: 12,
    marginTop: 8,
  },
  startBtn: {
    backgroundColor: PHASE_COLORS.run,
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: PHASE_COLORS.run,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  startBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  saveBtn: {
    backgroundColor: UI.card,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: UI.cardBorder,
  },
  saveBtnText: {
    color: UI.textSecondary,
    fontSize: 16,
    fontWeight: '600',
  },
});
