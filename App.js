/**
 * App.js — Root entry point for Interval Runner.
 *
 * Wraps the app in:
 *   SafeAreaProvider  → safe-area insets for notched devices
 *   WorkoutProvider   → global preset + history state
 *   NavigationContainer → React Navigation
 */

import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';

import { WorkoutProvider } from './src/context/WorkoutContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <WorkoutProvider>
        <NavigationContainer>
          {/* Light text on dark/coloured backgrounds throughout the app */}
          <StatusBar style="light" />
          <AppNavigator />
        </NavigationContainer>
      </WorkoutProvider>
    </SafeAreaProvider>
  );
}
