/**
 * RoundCounter — shows "Round X / Y" or "Round X / ∞" during a workout.
 *
 * Props:
 *   current      number  — current round (1-based)
 *   total        number | string  — total rounds or '∞'
 *   phase        string  — current PHASES value (used to hide when not in a run/walk phase)
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { UI } from '../constants/colors';
import { PHASES } from '../hooks/useTimer';

export default function RoundCounter({ current, total, phase }) {
  // Only show during run/walk phases
  const visible = phase === PHASES.RUN || phase === PHASES.WALK;
  if (!visible || !current) return null;

  const totalLabel = total === Infinity || total === '∞' ? '∞' : String(total);

  return (
    <View style={styles.container} accessibilityLabel={`Round ${current} of ${totalLabel}`}>
      <Text style={styles.label}>ROUND</Text>
      <Text style={styles.counter}>
        {current}
        <Text style={styles.total}> / {totalLabel}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  counter: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  total: {
    fontSize: 22,
    fontWeight: '400',
    color: 'rgba(255,255,255,0.6)',
  },
});
