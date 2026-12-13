import React from 'react';
import { Tabs } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { AppShell } from '../../src/components/AppShell';

/**
 * Tab layout.
 *
 * Routes, param contracts, and screen names are unchanged from before:
 *   index | analyze | history | learn  (+ additive analytics screen)
 *
 * The only change is chrome: the bottom tab bar is hidden and the whole
 * navigator is wrapped in the collapsible AppShell sidebar, which pushes
 * to the exact same existing routes.
 */
export default function TabLayout() {
  return (
    <AppShell>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: 'none' },
          sceneStyle: { backgroundColor: Colors.bg.primary },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="analyze" options={{ title: 'Analyze Content' }} />
        <Tabs.Screen name="history" options={{ title: 'Analysis History' }} />
        <Tabs.Screen name="learn" options={{ title: 'Learning Center' }} />
        <Tabs.Screen name="analytics" options={{ title: 'Analytics' }} />
      </Tabs>
    </AppShell>
  );
}