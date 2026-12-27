import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LockGate } from '@/components/lock-gate';
import { Opening } from '@/components/opening';
import { ReminderSync } from '@/components/reminder-sync';
import { DbProvider, useProfile } from '@/db/provider';
import type { Palette } from '@/theme';
import { palettes } from '@/theme/palette';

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
        <Stack.Screen name="edit-flower" options={{ presentation: 'modal' }} />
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

/** What the navigator paints behind a screen that is still loading. Without it that is light grey, in dark mode too. */
const behind = (base: typeof DefaultTheme, p: Palette) => ({
  ...base,
  colors: { ...base.colors, primary: p.cta, background: p.bg, card: p.card, text: p.ink, border: p.line },
});
const THEMES = { light: behind(DefaultTheme, palettes.still.light), dark: behind(DarkTheme, palettes.still.dark) };

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="auto" />
      <Opening>
        <DbProvider>
          <ReminderSync />
          <ThemeProvider value={THEMES[scheme]}>
            <LockGate>
              <Routes />
            </LockGate>
          </ThemeProvider>
        </DbProvider>
      </Opening>
    </GestureHandlerRootView>
  );
}
