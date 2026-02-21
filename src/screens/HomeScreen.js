/**
 * HomeScreen — Dashboard / entry point.
 *
 * Sections:
 *   1. Hero header with "Start Workout" CTA
 *   2. Saved (custom) presets — long-press to delete
 *   3. Built-in templates — read-only
 *   4. Shortcut to History
 */

import React, { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  StatusBar,
  SafeAreaView,
} from 'react-native';

import { useWorkout } from '../context/WorkoutContext';
import { BUILT_IN_PRESETS, DEFAULT_WORKOUT } from '../constants/presets';
import { UI, PHASE_COLORS } from '../constants/colors';
import WorkoutCard from '../components/WorkoutCard';

export default function HomeScreen({ navigation }) {
  const { savedPresets, deletePreset } = useWorkout();

  const startNew = useCallback(() => {
    navigation.navigate('WorkoutSetup', { workout: DEFAULT_WORKOUT });
  }, [navigation]);

  const openPreset = useCallback(
    (workout) => {
      navigation.navigate('WorkoutSetup', { workout });
    },
    [navigation]
  );

  const confirmDelete = useCallback(
    (preset) => {
      Alert.alert(
        'Delete Preset',
        `Remove "${preset.name}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => deletePreset(preset.id),
          },
        ]
      );
    },
    [deletePreset]
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ────────────────────────────────────── */}
        <View style={styles.header}>
          <Text style={styles.appTitle}>Interval{'\n'}Runner</Text>
          <Text style={styles.subtitle}>Run · Walk · Repeat</Text>

          {/* Main CTA */}
          <TouchableOpacity style={styles.ctaButton} onPress={startNew} activeOpacity={0.85}>
            <Text style={styles.ctaText}>+ New Workout</Text>
          </TouchableOpacity>
        </View>

        {/* ── Saved presets ─────────────────────────────── */}
        {savedPresets.length > 0 && (
          <Section title="My Workouts">
            {savedPresets.map((preset) => (
              <WorkoutCard
                key={preset.id}
                workout={preset}
                onPress={() => openPreset(preset)}
                onLongPress={() => confirmDelete(preset)}
              />
            ))}
          </Section>
        )}

        {/* ── Built-in templates ────────────────────────── */}
        <Section title="Preset Templates">
          {BUILT_IN_PRESETS.map((preset) => (
            <WorkoutCard
              key={preset.id}
              workout={preset}
              onPress={() => openPreset(preset)}
              isBuiltIn
            />
          ))}
        </Section>

        {/* ── History link ──────────────────────────────── */}
        <TouchableOpacity
          style={styles.historyBtn}
          onPress={() => navigation.navigate('History')}
          activeOpacity={0.7}
        >
          <Text style={styles.historyBtnText}>View Run History →</Text>
        </TouchableOpacity>

        <View style={styles.bottomPad} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Section wrapper ──────────────────────────────────────────────────────────

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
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
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },

  // Header
  header: {
    marginBottom: 32,
    paddingTop: 10,
  },
  appTitle: {
    color: '#FFFFFF',
    fontSize: 48,
    fontWeight: '900',
    lineHeight: 52,
    letterSpacing: -1,
  },
  subtitle: {
    color: UI.textMuted,
    fontSize: 15,
    marginTop: 6,
    marginBottom: 24,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontWeight: '500',
  },
  ctaButton: {
    backgroundColor: PHASE_COLORS.run,
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: PHASE_COLORS.run,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  // Sections
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    color: UI.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 12,
  },

  // History button
  historyBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: UI.cardBorder,
    borderRadius: 14,
    marginBottom: 20,
  },
  historyBtnText: {
    color: UI.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },

  bottomPad: {
    height: 40,
  },
});
