/**
 * WorkoutCard — a pressable card shown in preset/history lists.
 *
 * Props:
 *   workout     object  — workout config object
 *   onPress     () => void
 *   onLongPress () => void  (optional; e.g. for delete)
 *   showDate    boolean     (default false)
 *   date        string      ISO date string (used when showDate = true)
 *   totalElapsed  number    seconds (used for history entries)
 *   roundsCompleted number
 *   isBuiltIn   boolean     (built-in presets are not deletable)
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { UI, PHASE_COLORS } from '../constants/colors';
import { formatDuration, formatDate } from '../utils/storage';

/** Summarise run + walk durations as a short string: "1:00 / 2:00" */
function durationSummary(workout) {
  const run = toMMSS(workout.runDuration);
  const walk = toMMSS(workout.walkDuration);
  return `${run} run / ${walk} walk`;
}

function toMMSS({ minutes = 0, seconds = 0 } = {}) {
  const totalSecs = minutes * 60 + seconds;
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  if (s === 0) return `${m}:00`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function WorkoutCard({
  workout,
  onPress,
  onLongPress,
  showDate = false,
  date,
  totalElapsed,
  roundsCompleted,
  isBuiltIn = false,
}) {
  const rounds = workout?.infinite ? '∞' : workout?.rounds;
  const emoji = workout?.emoji ?? '🏃';
  const hasWarmup = (workout?.warmupDuration?.minutes > 0 || workout?.warmupDuration?.seconds > 0);
  const hasCooldown = (workout?.cooldownDuration?.minutes > 0 || workout?.cooldownDuration?.seconds > 0);

  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.card}
      activeOpacity={0.7}
    >
      {/* Left accent strip — coloured with the "run" phase colour */}
      <View style={[styles.accentBar, { backgroundColor: PHASE_COLORS.run }]} />

      {/* Main content */}
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.emoji}>{emoji}</Text>
          <View style={styles.titleWrap}>
            <Text style={styles.name} numberOfLines={1}>
              {workout?.name ?? 'Workout'}
            </Text>
            {showDate && date ? (
              <Text style={styles.meta}>{formatDate(date)}</Text>
            ) : (
              <Text style={styles.meta}>{durationSummary(workout)}</Text>
            )}
          </View>
        </View>

        {/* Stats pills */}
        <View style={styles.pills}>
          <Pill label={`${rounds} rounds`} />
          {hasWarmup && <Pill label="Warmup" color={PHASE_COLORS.warmup} />}
          {hasCooldown && <Pill label="Cooldown" color={PHASE_COLORS.cooldown} />}
          {totalElapsed != null && (
            <Pill label={formatDuration(totalElapsed)} color="#FFFFFF" />
          )}
          {roundsCompleted != null && (
            <Pill label={`${roundsCompleted} done`} />
          )}
          {isBuiltIn && <Pill label="Built-in" />}
        </View>
      </View>

      {/* Chevron */}
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
}

function Pill({ label, color }) {
  return (
    <View style={styles.pill}>
      <Text style={[styles.pillText, color ? { color } : {}]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: UI.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    marginBottom: 12,
    overflow: 'hidden',
  },
  accentBar: {
    width: 4,
    alignSelf: 'stretch',
  },
  content: {
    flex: 1,
    padding: 14,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emoji: {
    fontSize: 26,
  },
  titleWrap: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: UI.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  meta: {
    color: UI.textSecondary,
    fontSize: 12,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pillText: {
    color: UI.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  chevron: {
    color: UI.textMuted,
    fontSize: 24,
    paddingRight: 14,
  },
});
