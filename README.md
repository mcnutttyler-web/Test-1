# Interval Runner

A full-featured React Native (Expo) run/walk interval timer for iOS and Android.

---

## Features

| Feature | Details |
|---------|---------|
| **Interval Builder** | Set Run, Walk, Warmup, and Cool-Down durations (min:sec) |
| **Round control** | 1–50 rounds or infinite repeat |
| **Preset templates** | 6 built-in templates (Beginner, C25K, 5K, HIIT, Tabata, Endurance) |
| **Save custom workouts** | Name and save your own presets |
| **Phase colours** | Full-screen background changes colour per phase (warmup/run/walk/cooldown) |
| **Large countdown** | 96pt MM:SS timer with per-second pulse animation |
| **Next-phase preview** | Always know what's coming up |
| **Voice prompts (TTS)** | expo-speech — "Run!", "Walk. Recover.", etc. |
| **Haptic feedback** | expo-haptics — distinct vibration on every transition |
| **Background notifications** | expo-notifications — phase banners even when phone is locked |
| **Screen-awake** | expo-keep-awake keeps screen on during workout |
| **Pause / Resume / Skip / Restart** | Full playback control |
| **Auto-save to history** | Every completed run is logged automatically |
| **Run History** | Date, duration, rounds — long-press to delete |
| **Drift-free timing** | `Date.now()` timestamps, not setInterval counts |

---

## Tech stack

- **React Native** (via Expo SDK 51)
- **React Navigation** v6 (native stack)
- `expo-speech` — Text-to-Speech
- `expo-haptics` — haptic feedback
- `expo-av` — (ready for audio beep files)
- `expo-notifications` — background transition alerts
- `expo-task-manager` — background task support
- `expo-keep-awake` — prevent screen sleep
- `expo-linear-gradient` — phase gradient backgrounds
- `@react-native-async-storage/async-storage` — preset + history persistence

---

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Expo CLI](https://docs.expo.dev/get-started/installation/)
- Expo Go app on your iOS or Android device (for quick testing)

### Install & run

```bash
# 1. Install dependencies
npm install

# 2. Start the Expo development server
npx expo start

# 3. Scan the QR code with Expo Go, or press:
#    i → open iOS simulator
#    a → open Android emulator
```

### Building for production

```bash
# iOS
npx expo build:ios

# Android
npx expo build:android
```

---

## Project structure

```
interval-runner/
├── App.js                          # Root component
├── app.json                        # Expo config
├── package.json
├── babel.config.js
└── src/
    ├── constants/
    │   ├── colors.js               # Phase colours, UI palette
    │   └── presets.js              # Built-in workout templates
    ├── context/
    │   └── WorkoutContext.js       # Global preset + history state
    ├── hooks/
    │   ├── useTimer.js             # Core timer state machine
    │   └── useAudio.js             # TTS + haptic feedback
    ├── navigation/
    │   └── AppNavigator.js         # Stack navigator
    ├── screens/
    │   ├── HomeScreen.js           # Dashboard / preset list
    │   ├── WorkoutSetupScreen.js   # Configure a workout
    │   ├── ActiveTimerScreen.js    # Running countdown
    │   ├── CompletionScreen.js     # Post-workout summary
    │   └── HistoryScreen.js        # Past runs
    ├── components/
    │   ├── TimerDisplay.js         # Big MM:SS countdown
    │   ├── PhaseIndicator.js       # Phase label + "Next:" pill
    │   ├── RoundCounter.js         # "Round X / Y"
    │   ├── DurationPicker.js       # +/− stepper for min:sec
    │   └── WorkoutCard.js          # Preset / history list card
    └── utils/
        ├── storage.js              # AsyncStorage helpers
        └── notifications.js        # Local notification scheduling
```

---

## Timer logic (`useTimer`)

```
idle  →  warmup (if > 0s)  →  run  →  walk  →  run  →  walk …
                                           ↓ (after N rounds)
                                       cooldown (if > 0s)  →  finished
```

- `buildSchedule(workout)` converts a workout config into a flat ordered array of phase entries, each with `startOffset` / `endOffset` in ms from workout start.
- The tick function computes `adjustedElapsed = Date.now() − workoutStartTime − totalPausedMs` and compares it against the schedule to find the current phase — **no drift, ever**.
- Pause/resume works by accumulating `totalPausedMs`; skip works by subtracting the jump distance from `totalPausedMs`.

---

## Adding real audio beeps

Drop a `beep.mp3` into the `assets/` folder, then in `src/hooks/useAudio.js`:

```js
import { Audio } from 'expo-av';

// Load once at startup
const { sound } = await Audio.Sound.createAsync(require('../../assets/beep.mp3'));
// Play on phase change
await sound.replayAsync();
```

---

## Roadmap

- [ ] iOS Widget / Android Quick Tile
- [ ] GPS distance-based intervals
- [ ] Apple Watch / Wear OS companion
- [ ] Music ducking during voice prompts
- [ ] Custom TTS voice selection
- [ ] Export history as CSV
