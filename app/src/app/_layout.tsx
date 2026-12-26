import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LockGate } from '@/components/lock-gate';
import { ReminderSync } from '@/components/reminder-sync';
import { DbProvider, useProfile } from '@/db/provider';

void SplashScreen.preventAutoHideAsync();

function Routes() {
  const { profile } = useProfile();
  const onboarded = profile !== null;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={onboarded}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="edit-pack" options={{ presentation: 'modal' }} />
        <Stack.Screen name="day" options={{ presentation: 'modal' }} />
        <Stack.Screen name="new-pack" options={{ presentation: 'modal' }} />
        <Stack.Screen name="edit-pill" options={{ presentation: 'modal' }} />
        <Stack.Screen name="edit-stock" options={{ presentation: 'modal' }} />
        <Stack.Screen name="edit-country" options={{ presentation: 'modal' }} />
        <Stack.Screen name="edit-period-look" options={{ presentation: 'modal' }} />
        <Stack.Screen name="pill-help" options={{ presentation: 'modal' }} />
        <Stack.Screen name="start-pill" options={{ presentation: 'modal' }} />
        <Stack.Screen name="add-period" options={{ presentation: 'modal' }} />
        <Stack.Screen name="edit-reminder" options={{ presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={!onboarded}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <DbProvider>
        <StatusBar style="auto" />
        <ReminderSync />
        <LockGate>
          <Routes />
        </LockGate>
      </DbProvider>
    </GestureHandlerRootView>
  );
}
