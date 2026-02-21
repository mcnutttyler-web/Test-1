/**
 * PhaseIndicator — displays the current phase label + an optional "Next" pill.
 *
 * Props:
 *   phase       string   — current PHASES value
 *   nextPhase   string   — upcoming PHASES value (or null)
 *   nextRound   number   — upcoming round number
 *   totalRounds string   — total rounds (number or '∞')
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PHASE_LABELS, PHASE_COLORS, UI } from '../constants/colors';
import { PHASES } from '../hooks/useTimer';

export default function PhaseIndicator({
  phase,
  nextPhase,
  nextRound,
  totalRounds,
}) {
  const label = PHASE_LABELS[phase] ?? phase;
  const nextLabel = nextPhase ? PHASE_LABELS[nextPhase] : null;

  return (
    <View style={styles.container}>
      {/* Current phase */}
      <Text style={styles.phaseLabel} accessibilityRole="header">
        {label}
      </Text>

      {/* Next phase pill — hidden on finish */}
      {nextLabel && phase !== PHASES.FINISHED && (
        <View style={[styles.nextPill, { borderColor: PHASE_COLORS[nextPhase] + '80' }]}>
          <Text style={styles.nextText}>
            Next:{' '}
            <Text style={[styles.nextPhaseText, { color: PHASE_COLORS[nextPhase] }]}>
              {nextLabel}
            </Text>
            {nextRound > 0 && nextPhase !== PHASES.COOLDOWN && nextPhase !== PHASES.FINISHED
              ? ` · Rnd ${nextRound}`
              : ''}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 10,
  },
  phaseLabel: {
    fontSize: 38,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 1,
    textTransform: 'uppercase',
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  nextPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  nextText: {
    color: UI.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  nextPhaseText: {
    fontWeight: '700',
  },
});
