/**
 * Local notification helpers for background timer support.
 *
 * When the app is backgrounded, we schedule local notifications for
 * every upcoming phase transition. This keeps the user informed even
 * with the screen locked. When the app returns to the foreground the
 * caller should cancel all pending notifications.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { PHASES } from '../hooks/useTimer';

/** Configure how notifications appear while the app is in the foreground */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: false, // Don't overlap with in-app UI
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Request OS permission for local notifications. Returns true if granted. */
export async function requestNotificationPermissions() {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

const PHASE_NOTIFICATION_BODY = {
  [PHASES.WARMUP]: '🔥 Warming up — take it easy',
  [PHASES.RUN]: '🏃 Run! Push it!',
  [PHASES.WALK]: '🚶 Walk — catch your breath',
  [PHASES.COOLDOWN]: '❄️ Cool down — almost done',
  [PHASES.FINISHED]: '🎉 Workout complete! Great job!',
};

/**
 * Schedule a local notification for every upcoming phase transition.
 *
 * @param {Array}  schedule        - Phase schedule built by buildSchedule()
 * @param {number} workoutStartMs  - Date.now() value when workout started
 * @param {number} totalPausedMs   - Accumulated pause time in milliseconds
 */
export async function schedulePhaseNotifications(
  schedule,
  workoutStartMs,
  totalPausedMs
) {
  // Cancel any stale notifications first
  await Notifications.cancelAllScheduledNotificationsAsync();

  const now = Date.now();

  for (const entry of schedule) {
    if (!entry || entry.phase === PHASES.IDLE) continue;

    // Wall-clock time when this phase begins (accounting for pauses)
    const wallClockStart = workoutStartMs + entry.startOffset + totalPausedMs;
    const secondsFromNow = (wallClockStart - now) / 1000;

    // Skip phases that have already started or start in ≤1 s
    if (secondsFromNow <= 1) continue;

    const roundLabel =
      entry.round > 0 ? ` (Round ${entry.round})` : '';

    const title =
      entry.phase === PHASES.FINISHED
        ? 'Workout Complete!'
        : `Interval Runner${roundLabel}`;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body: PHASE_NOTIFICATION_BODY[entry.phase] ?? entry.phase,
        sound: Platform.OS === 'ios' ? 'default' : true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger: {
        seconds: Math.floor(secondsFromNow),
      },
    });
  }
}

/** Cancel all scheduled phase-transition notifications */
export async function cancelAllNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
