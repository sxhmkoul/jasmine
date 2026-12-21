import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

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
      </Stack.Protected>
      <Stack.Protected guard={!onboarded}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <DbProvider>
      <StatusBar style="auto" />
      <Routes />
    </DbProvider>
  );
}
