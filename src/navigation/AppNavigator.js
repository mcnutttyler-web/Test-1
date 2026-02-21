/**
 * AppNavigator — root stack navigator.
 *
 * Screens:
 *   Home         → dashboard / preset list
 *   WorkoutSetup → configure a new or existing workout
 *   ActiveTimer  → running countdown
 *   Completion   → post-workout summary
 *   History      → list of past runs
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from '../screens/HomeScreen';
import WorkoutSetupScreen from '../screens/WorkoutSetupScreen';
import ActiveTimerScreen from '../screens/ActiveTimerScreen';
import CompletionScreen from '../screens/CompletionScreen';
import HistoryScreen from '../screens/HistoryScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#0A0A1A' },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="WorkoutSetup" component={WorkoutSetupScreen} />
      <Stack.Screen
        name="ActiveTimer"
        component={ActiveTimerScreen}
        options={{ gestureEnabled: false }} // Prevent accidental swipe-back
      />
      <Stack.Screen name="Completion" component={CompletionScreen} />
      <Stack.Screen name="History" component={HistoryScreen} />
    </Stack.Navigator>
  );
}
