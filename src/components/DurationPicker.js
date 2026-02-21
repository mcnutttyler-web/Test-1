/**
 * DurationPicker — inline +/− stepper for a {minutes, seconds} duration.
 *
 * Props:
 *   label       string  — displayed above the picker
 *   value       { minutes: number, seconds: number }
 *   onChange    (value) => void
 *   maxMinutes  number  (default 60)
 *   optional    boolean — when true, shows a toggle to enable/disable the field
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Switch,
} from 'react-native';
import { UI } from '../constants/colors';

// ─────────────────────────────────────────────
// Sub-component: a single +/− column
// ─────────────────────────────────────────────

function Stepper({ value, onIncrement, onDecrement, label, disabled }) {
  return (
    <View style={styles.stepperWrap}>
      <TouchableOpacity
        onPress={onIncrement}
        disabled={disabled}
        style={[styles.stepBtn, disabled && styles.stepBtnDisabled]}
        hitSlop={{ top: 10, bottom: 10, left: 12, right: 12 }}
      >
        <Text style={[styles.stepBtnText, disabled && styles.disabledText]}>＋</Text>
      </TouchableOpacity>

      <Text style={[styles.stepValue, disabled && styles.disabledText]}>
        {String(value).padStart(2, '0')}
      </Text>

      <TouchableOpacity
        onPress={onDecrement}
        disabled={disabled}
        style={[styles.stepBtn, disabled && styles.stepBtnDisabled]}
        hitSlop={{ top: 10, bottom: 10, left: 12, right: 12 }}
      >
        <Text style={[styles.stepBtnText, disabled && styles.disabledText]}>−</Text>
      </TouchableOpacity>

      <Text style={[styles.stepLabel, disabled && styles.disabledText]}>{label}</Text>
    </View>
  );
}

// ─────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────

export default function DurationPicker({
  label,
  value,
  onChange,
  maxMinutes = 60,
  optional = false,
}) {
  // optional picker starts disabled when both minutes and seconds are 0
  const [enabled, setEnabled] = useState(
    optional ? (value.minutes > 0 || value.seconds > 0) : true
  );

  const disabled = optional && !enabled;

  function toggleEnabled(val) {
    setEnabled(val);
    if (!val) onChange({ minutes: 0, seconds: 0 });
  }

  function changeMinutes(delta) {
    const next = Math.min(maxMinutes, Math.max(0, value.minutes + delta));
    onChange({ ...value, minutes: next });
  }

  function changeSeconds(delta) {
    let nextSeconds = value.seconds + delta;
    let nextMinutes = value.minutes;

    if (nextSeconds >= 60) {
      nextSeconds = 0;
      nextMinutes = Math.min(maxMinutes, nextMinutes + 1);
    } else if (nextSeconds < 0) {
      if (nextMinutes > 0) {
        nextSeconds = 55; // step down to 55
        nextMinutes = nextMinutes - 1;
      } else {
        nextSeconds = 0;
      }
    }
    onChange({ minutes: nextMinutes, seconds: nextSeconds });
  }

  return (
    <View style={styles.container}>
      {/* Label row */}
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {optional && (
          <View style={styles.toggleRow}>
            <Text style={styles.optionalText}>{enabled ? 'On' : 'Off'}</Text>
            <Switch
              value={enabled}
              onValueChange={toggleEnabled}
              trackColor={{ false: UI.buttonDisabled, true: UI.accent }}
              thumbColor="#FFFFFF"
              style={styles.switch}
            />
          </View>
        )}
      </View>

      {/* Steppers */}
      <View style={[styles.steppers, disabled && styles.steppersDisabled]}>
        <Stepper
          value={value.minutes}
          onIncrement={() => changeMinutes(1)}
          onDecrement={() => changeMinutes(-1)}
          label="min"
          disabled={disabled}
        />
        <Text style={[styles.colon, disabled && styles.disabledText]}>:</Text>
        <Stepper
          value={value.seconds}
          onIncrement={() => changeSeconds(5)}  // 5-second steps for seconds
          onDecrement={() => changeSeconds(-5)}
          label="sec"
          disabled={disabled}
        />
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  label: {
    color: UI.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  optionalText: {
    color: UI.textMuted,
    fontSize: 12,
  },
  switch: {
    transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }],
  },
  steppers: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: UI.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 8,
  },
  steppersDisabled: {
    opacity: 0.35,
  },
  stepperWrap: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: UI.buttonActive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    backgroundColor: 'transparent',
  },
  stepBtnText: {
    color: UI.textPrimary,
    fontSize: 22,
    fontWeight: '300',
    lineHeight: 26,
  },
  stepValue: {
    color: UI.textPrimary,
    fontSize: 36,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    minWidth: 56,
    textAlign: 'center',
  },
  stepLabel: {
    color: UI.textMuted,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  colon: {
    color: UI.textPrimary,
    fontSize: 36,
    fontWeight: '300',
    paddingBottom: 8,
  },
  disabledText: {
    color: UI.textMuted,
  },
});
