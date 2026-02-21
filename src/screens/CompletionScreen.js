/**
 * CompletionScreen — post-workout summary.
 *
 * Shows:
 *   • Celebration header
 *   • Stats: total time, rounds completed, workout name
 *   • "Save to History" button
 *   • "Do It Again" button (re-run same workout)
 *   • "Go Home" button
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useWorkout } from '../context/WorkoutContext';
import { PHASE_COLORS, UI } from '../constants/colors';
import { formatDuration } from '../utils/storage';

export default function CompletionScreen({ navigation, route }) {
  const { workout, totalElapsed = 0, roundsCompleted = 0 } = route.params ?? {};
  const { addHistory } = useWorkout();
  const [saved, setSaved] = useState(false);

  // ── Entrance animation ──────────────────────────────────────────────────
  const scale = useRef(new Animated.Value(0.7)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }),
      Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  // ── Save to history ─────────────────────────────────────────────────────
  async function handleSave() {
    if (saved) return;
    await addHistory({
      workoutName: workout?.name ?? 'Workout',
      totalElapsed,
      roundsCompleted,
      workout,
    });
    setSaved(true);
  }

  // Auto-save on mount
  useEffect(() => {
    handleSave();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Celebration header ──────────────────────── */}
        <Animated.View style={[styles.emojiWrap, { transform: [{ scale }], opacity }]}>
          <Text style={styles.trophy}>🏅</Text>
        </Animated.View>

        <Animated.View style={{ opacity }}>
          <Text style={styles.title}>Workout{'\n'}Complete!</Text>
          <Text style={styles.subtitle}>You crushed it — great work!</Text>
        </Animated.View>

        {/* ── Stats ───────────────────────────────────── */}
        <View style={styles.statsGrid}>
          <StatCard label="Total Time" value={formatDuration(totalElapsed)} accent={PHASE_COLORS.run} />
          <StatCard
            label="Rounds"
            value={
              roundsCompleted === '∞'
                ? '∞'
                : String(roundsCompleted)
            }
            accent={PHASE_COLORS.walk}
          />
          <StatCard
            label="Workout"
            value={workout?.name ?? '—'}
            accent={PHASE_COLORS.warmup}
            wide
          />
        </View>

        {/* ── Saved badge ─────────────────────────────── */}
        {saved && (
          <View style={styles.savedBadge}>
            <Text style={styles.savedText}>✓ Saved to history</Text>
          </View>
        )}

        {/* ── Action buttons ──────────────────────────── */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.againBtn}
            onPress={() =>
              navigation.replace('ActiveTimer', { workout })
            }
            activeOpacity={0.85}
          >
            <Text style={styles.againBtnText}>▶  Do It Again</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.homeBtn}
            onPress={() => navigation.navigate('Home')}
            activeOpacity={0.8}
          >
            <Text style={styles.homeBtnText}>← Back to Home</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────
// StatCard sub-component
// ─────────────────────────────────────────────

function StatCard({ label, value, accent, wide = false }) {
  return (
    <View style={[styles.statCard, wide && styles.statCardWide]}>
      <View style={[styles.statAccent, { backgroundColor: accent }]} />
      <View style={styles.statBody}>
        <Text style={styles.statLabel}>{label}</Text>
        <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: UI.background,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 40,
  },

  emojiWrap: {
    marginBottom: 16,
  },
  trophy: {
    fontSize: 90,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 46,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 50,
    letterSpacing: -1,
    marginBottom: 10,
  },
  subtitle: {
    color: UI.textMuted,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 36,
  },

  // Stats grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    width: '100%',
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: UI.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  statCardWide: {
    width: '100%',
    flex: 0,
  },
  statAccent: {
    width: 4,
  },
  statBody: {
    flex: 1,
    padding: 16,
    gap: 4,
  },
  statLabel: {
    color: UI.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },

  // Saved badge
  savedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${PHASE_COLORS.finished}22`,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: `${PHASE_COLORS.finished}55`,
    marginBottom: 28,
  },
  savedText: {
    color: PHASE_COLORS.finished,
    fontSize: 14,
    fontWeight: '600',
  },

  // Buttons
  actions: {
    width: '100%',
    gap: 12,
  },
  againBtn: {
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
  againBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  homeBtn: {
    backgroundColor: UI.card,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: UI.cardBorder,
  },
  homeBtnText: {
    color: UI.textSecondary,
    fontSize: 16,
    fontWeight: '600',
  },
});
