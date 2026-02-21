/**
 * TimerDisplay — the big MM:SS countdown shown on the active timer screen.
 *
 * Props:
 *   seconds   number  — remaining seconds (may be fractional)
 *   phase     string  — current PHASES value (used for color)
 *   style     object  — optional additional styles for the container
 */

import React, { useEffect, useRef } from 'react';
import { Text, StyleSheet, Animated, View } from 'react-native';
import { PHASE_COLORS } from '../constants/colors';

/** Format a floating-point second count as MM:SS */
function formatCountdown(totalSeconds) {
  const s = Math.ceil(totalSeconds); // round up so we show :01 not :00 until done
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export default function TimerDisplay({ seconds, phase, style }) {
  // Flash animation when seconds reach a low count
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const prevSecondsRef = useRef(seconds);

  useEffect(() => {
    const prev = prevSecondsRef.current;
    prevSecondsRef.current = seconds;

    // Pulse on each whole-second tick
    const prevInt = Math.ceil(prev);
    const currInt = Math.ceil(seconds);
    if (prevInt !== currInt && seconds > 0) {
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: seconds <= 5 ? 1.12 : 1.04, // bigger pulse when nearly done
          duration: 80,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [seconds, scaleAnim]);

  const timeStr = formatCountdown(seconds);

  return (
    <View style={[styles.container, style]}>
      <Animated.Text
        style={[
          styles.countdown,
          { transform: [{ scale: scaleAnim }] },
          seconds <= 5 && seconds > 0 && styles.urgentText,
        ]}
        accessibilityLabel={`Time remaining: ${timeStr}`}
        accessibilityRole="timer"
      >
        {timeStr}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdown: {
    fontSize: 96,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    letterSpacing: -2,
    // Subtle text shadow for readability on colored backgrounds
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  urgentText: {
    // Slight warm tint when timer is almost up
    color: '#FFE5E5',
  },
});
