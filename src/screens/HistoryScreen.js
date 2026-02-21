/**
 * HistoryScreen — list of past completed runs.
 *
 * Features:
 *   • Chronological list with date, workout name, total time, rounds
 *   • Swipe-to-delete (long-press) for individual entries
 *   • "Clear All" with confirmation
 *   • Empty state illustration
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useWorkout } from '../context/WorkoutContext';
import { UI, PHASE_COLORS } from '../constants/colors';
import { formatDuration, formatDate } from '../utils/storage';

export default function HistoryScreen({ navigation }) {
  const { history, deleteHistory, clearHistory } = useWorkout();

  const handleDeleteEntry = useCallback(
    (entry) => {
      Alert.alert(
        'Delete Entry',
        `Remove this run from "${entry.workoutName}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => deleteHistory(entry.id),
          },
        ]
      );
    },
    [deleteHistory]
  );

  const handleClearAll = useCallback(() => {
    if (history.length === 0) return;
    Alert.alert(
      'Clear All History',
      'This will permanently delete all your run history. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: clearHistory,
        },
      ]
    );
  }, [history.length, clearHistory]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" />

      {/* ── Header ──────────────────────────────────── */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={styles.backBtn}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.screenTitle}>Run History</Text>
        <TouchableOpacity onPress={handleClearAll} hitSlop={12}>
          <Text style={[styles.clearBtn, history.length === 0 && styles.clearBtnDisabled]}>
            Clear
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── List or empty state ──────────────────────── */}
      {history.length === 0 ? (
        <EmptyState />
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Summary banner */}
          <View style={styles.summaryBanner}>
            <Text style={styles.summaryText}>
              {history.length} run{history.length !== 1 ? 's' : ''} logged
            </Text>
            <Text style={styles.summaryText}>
              {formatDuration(history.reduce((acc, h) => acc + (h.totalElapsed ?? 0), 0))} total
            </Text>
          </View>

          {history.map((entry) => (
            <HistoryEntry
              key={entry.id}
              entry={entry}
              onLongPress={() => handleDeleteEntry(entry)}
              onPress={() =>
                navigation.navigate('WorkoutSetup', { workout: entry.workout })
              }
            />
          ))}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────
// HistoryEntry row
// ─────────────────────────────────────────────

function HistoryEntry({ entry, onPress, onLongPress }) {
  const roundsLabel =
    entry.roundsCompleted === '∞'
      ? '∞ rounds'
      : `${entry.roundsCompleted} round${entry.roundsCompleted !== 1 ? 's' : ''}`;

  return (
    <TouchableOpacity
      style={styles.entryCard}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
    >
      <View style={[styles.entryAccent, { backgroundColor: PHASE_COLORS.run }]} />

      <View style={styles.entryContent}>
        <View style={styles.entryTop}>
          <Text style={styles.entryName} numberOfLines={1}>
            {entry.workoutName ?? 'Workout'}
          </Text>
          <Text style={styles.entryDate}>{formatDate(entry.date)}</Text>
        </View>
        <View style={styles.entryStats}>
          <StatPill label="⏱" value={formatDuration(entry.totalElapsed ?? 0)} />
          <StatPill label="🔄" value={roundsLabel} />
        </View>
      </View>

      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
}

function StatPill({ label, value }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillEmoji}>{label}</Text>
      <Text style={styles.pillText}>{value}</Text>
    </View>
  );
}

// ─────────────────────────────────────────────
// Empty state
// ─────────────────────────────────────────────

function EmptyState() {
  return (
    <View style={styles.emptyWrap}>
      <Text style={styles.emptyEmoji}>🏃</Text>
      <Text style={styles.emptyTitle}>No runs yet</Text>
      <Text style={styles.emptySubtitle}>
        Complete a workout to see your history here.
      </Text>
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
  clearBtn: {
    color: UI.danger,
    fontSize: 15,
    fontWeight: '600',
  },
  clearBtnDisabled: {
    opacity: 0.3,
  },

  scroll: { flex: 1 },
  listContent: { paddingHorizontal: 20, paddingTop: 16 },

  // Summary banner
  summaryBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: UI.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: UI.cardBorder,
  },
  summaryText: {
    color: UI.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },

  // Entry card
  entryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: UI.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    marginBottom: 10,
    overflow: 'hidden',
  },
  entryAccent: {
    width: 4,
    alignSelf: 'stretch',
  },
  entryContent: {
    flex: 1,
    padding: 14,
    gap: 8,
  },
  entryTop: {
    gap: 2,
  },
  entryName: {
    color: UI.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  entryDate: {
    color: UI.textMuted,
    fontSize: 12,
  },
  entryStats: {
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  pillEmoji: {
    fontSize: 11,
  },
  pillText: {
    color: UI.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  chevron: {
    color: UI.textMuted,
    fontSize: 24,
    paddingRight: 14,
  },

  // Empty state
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 60,
    gap: 12,
  },
  emptyEmoji: {
    fontSize: 72,
    marginBottom: 8,
  },
  emptyTitle: {
    color: UI.textPrimary,
    fontSize: 22,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: UI.textMuted,
    fontSize: 15,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});
