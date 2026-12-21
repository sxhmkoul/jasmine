import Constants from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, Switch, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DetailRow } from '@/components/today';
import { Card, Press, PrimaryButton, T } from '@/components/ui';
import { getActivePill, stopPill, type ActivePill } from '@/data/pill';
import { deleteEverything, setAppLock } from '@/data/settings';
import { useDb, useProfile } from '@/db/provider';
import { parseYmd, toYmd } from '@/domain/dates';
import { packStartFor } from '@/domain/pill';
import { resetOnboarding } from '@/onboarding';
import { radius, space, usePalette } from '@/theme';
import { useTint } from '@/use-tint';

const SHORT = { month: 'short', day: 'numeric' } as const;

function formatReminder(t: string | null): string {
  if (!t) return 'Off';
  const [h, m] = t.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export default function Settings() {
  const db = useDb();
  const router = useRouter();
  const { profile, reloadProfile } = useProfile();
  const reduceMotion = useReducedMotion();
  const p = usePalette(useTint());
  const [pill, setPill] = useState<ActivePill | null>(null);
  const [lockMessage, setLockMessage] = useState<string | null>(null);

  useFocusEffect(useCallback(() => { void getActivePill(db).then(setPill); }, [db]));

  async function toggleLock(on: boolean) {
    setLockMessage(null);
    if (on) {
      const level = await LocalAuthentication.getEnrolledLevelAsync();
      if (level === LocalAuthentication.SecurityLevel.NONE) {
        setLockMessage('Set a screen lock, fingerprint or face on your phone first, then come back.');
        return;
      }
      const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Turn on app lock' });
      if (!result.success) return;
    }
    await setAppLock(db, on);
    await reloadProfile();
  }

  function confirmStop() {
    Alert.alert('Stop the pill?', 'Jasmine stops tracking pills from today. Everything you logged is kept, and you can set the pill up again any time.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Stop the pill',
        onPress: () => {
          if (pill) void stopPill(db, pill, toYmd(new Date())).then(() => setPill(null));
        },
      },
    ]);
  }

  function confirmDelete() {
    Alert.alert(
      'Delete everything?',
      'This removes all your logs, your pill schedule and your reminder from this phone. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete everything',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              await deleteEverything(db);
              resetOnboarding();
              await reloadProfile();
            })();
          },
        },
      ],
    );
  }

  const today = toYmd(new Date());
  const packStart = pill ? packStartFor(pill.schedule, today) : null;

  return (
    <Animated.View style={{ flex: 1, backgroundColor: p.bg, transitionProperty: 'backgroundColor', transitionDuration: reduceMotion ? 150 : 600, transitionTimingFunction: 'ease-in-out' }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={{ padding: space.screen, gap: space.md, paddingBottom: 120 }}>
          <T p={p} v="title" accessibilityRole="header">Settings</T>

          <Card p={p} style={{ gap: space.xs }}>
            <T p={p} v="headline" style={{ marginBottom: space.xxs }}>Pill</T>
            {pill ? (
              <>
              <DetailRow p={p} label="Layout" value={`${pill.schedule.activeDays} active · ${pill.schedule.breakDays} off`} onEdit={() => router.push('/edit-layout')} />
              {packStart ? <DetailRow p={p} label="Pack started" value={parseYmd(packStart).toLocaleDateString([], SHORT)} onEdit={() => router.push('/edit-pack')} /> : null}
                <Press onPress={confirmStop} accessibilityLabel="Stop the pill" style={{ height: 52, borderRadius: radius.full, borderWidth: 1.5, borderColor: p.cta, alignItems: 'center', justifyContent: 'center' }}>
                  <T p={p} v="label">Stop the pill</T>
                </Press>
              </>
            ) : (
              <>
                <T p={p} v="callout" c="ink2">You are not tracking a pill.</T>
                <PrimaryButton p={p} label="Set up the pill" onPress={() => router.push('/start-pill')} />
              </>
            )}
          </Card>

          <Card p={p}>
            <T p={p} v="headline" style={{ marginBottom: space.xxs }}>Reminder</T>
            <DetailRow p={p} label="Daily reminder" value={formatReminder(profile?.reminderTime ?? null)} onEdit={() => router.push('/edit-reminder')} />
          </Card>

          <Card p={p} style={{ gap: space.xs }}>
            <T p={p} v="headline">Privacy</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
              <View style={{ flex: 1, paddingRight: space.sm }}>
                <T p={p} v="bodyStrong">App lock</T>
                <T p={p} v="callout" c="ink2">Ask for your fingerprint, face or phone PIN. Locks again after 5 minutes away.</T>
              </View>
              <Switch value={profile?.appLock === true} onValueChange={(v) => void toggleLock(v)} trackColor={{ true: p.cta, false: p.tile }} accessibilityLabel="App lock" />
            </View>
            {lockMessage ? <T p={p} v="callout" c="ink2" accessibilityLiveRegion="polite">{lockMessage}</T> : null}
            <T p={p} v="callout" c="ink2">Everything stays on this phone. There is no account, no cloud and no tracking.</T>
          </Card>

          <Card p={p} style={{ gap: space.sm }}>
            <T p={p} v="headline">Your data</T>
            <Press onPress={confirmDelete} accessibilityLabel="Delete everything" style={{ height: 52, borderRadius: radius.full, borderWidth: 1.5, borderColor: p.danger, alignItems: 'center', justifyContent: 'center' }}>
              <T p={p} v="label" style={{ color: p.danger }}>Delete everything</T>
            </Press>
          </Card>

          <T p={p} v="caption" c="ink2" style={{ textAlign: 'center' }}>Jasmine {Constants.expoConfig?.version ?? ''} · Open source</T>
        </ScrollView>
      </SafeAreaView>
    </Animated.View>
  );
}
