import Constants from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HelpButton } from '@/components/help-button';
import { DetailRow } from '@/components/today';
import { Card, GhostButton, PrimaryButton, T, Toggle } from '@/components/ui';
import { getActivePill, stopPill, type ActivePill } from '@/data/pill';
import { syncReminder } from '@/data/reminder';
import { deleteEverything, setAppLock } from '@/data/settings';
import { useDb, useProfile } from '@/db/provider';
import { parseYmd, toYmd } from '@/domain/dates';
import { countryName } from '@/domain/pills';
import { canChooseFlower, getFlower } from '@/flower';
import { resetOnboarding } from '@/onboarding';
import { space, usePalette } from '@/theme';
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
  const [pill, setPill] = useState<ActivePill | null | undefined>(undefined);
  const [flower, setFlower] = useState(getFlower);
  const [lockMessage, setLockMessage] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    void getActivePill(db).then(setPill);
    setFlower(getFlower());
  }, [db]));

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
          if (pill) void stopPill(db, pill, toYmd(new Date())).then(() => { setPill(null); return syncReminder(db); });
        },
      },
    ]);
  }

  function confirmDelete() {
    Alert.alert(
      'Delete everything?',
      'This removes all your logs, your pill packs and your reminders from this phone. It cannot be undone.',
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

  const packStart = pill?.schedule.packs.at(-1);

  return (
    <Animated.View style={{ flex: 1, backgroundColor: p.bg, transitionProperty: 'backgroundColor', transitionDuration: reduceMotion ? 150 : 600, transitionTimingFunction: 'ease-in-out' }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={{ padding: space.screen, gap: space.md, paddingBottom: 120 }}>
          <T p={p} v="title" accessibilityRole="header">Settings</T>
          {pill === undefined ? null : (
            <>
              <Card p={p} style={{ gap: space.xs }}>
                <T p={p} v="headline" style={{ marginBottom: space.xxs }}>Pill</T>
                {pill ? (
                  <>
                    <DetailRow p={p} label="Pill" value={pill.brand ?? 'Not listed'} mark="arrow" onEdit={() => router.push('/edit-pill')} />
                    <DetailRow p={p} label="Layout" value={`${pill.schedule.activeDays} active · ${pill.schedule.breakDays} off`} />
                    {packStart ? <DetailRow p={p} label="Pack started" value={parseYmd(packStart).toLocaleDateString([], SHORT)} mark="arrow" onEdit={() => router.push('/edit-pack')} /> : null}
                    <DetailRow p={p} label="Packs left" value={pill.left === null ? 'Not counted' : String(pill.left)} mark="arrow" onEdit={() => router.push('/edit-stock')} />
                    <DetailRow p={p} label="Country" value={countryName(profile?.country ?? null)} mark="arrow" onEdit={() => router.push('/edit-country')} />
                    <HelpButton p={p} brand={pill.brand} country={profile?.country ?? null} label={`Questions about ${pill.brand}`} />
                    <GhostButton p={p} label="Stop the pill" onPress={confirmStop} />
                  </>
                ) : (
                  <>
                    <T p={p} v="callout" c="ink2">You are not tracking a pill.</T>
                    <PrimaryButton p={p} label="Set up the pill" onPress={() => router.push('/start-pill')} />
                  </>
                )}
              </Card>

              <Card p={p}>
                <T p={p} v="headline" style={{ marginBottom: space.xxs }}>Period</T>
                <DetailRow p={p} label="Picture" value={profile?.periodLook === 'rose' ? 'Rose' : 'Drop'} mark="arrow" onEdit={() => router.push('/edit-period-look')} />
              </Card>

              <Card p={p}>
                <T p={p} v="headline" style={{ marginBottom: space.xxs }}>Reminder</T>
                <DetailRow p={p} label="Daily reminder" value={formatReminder(profile?.reminderTime ?? null)} mark="arrow" onEdit={() => router.push('/edit-reminder')} />
              </Card>

              <Card p={p} style={{ gap: space.xs }}>
                <T p={p} v="headline">Privacy</T>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
                  <View style={{ flex: 1, paddingRight: space.sm }}>
                    <T p={p} v="bodyStrong">App lock</T>
                    <T p={p} v="callout" c="ink2">Ask for your fingerprint, face or phone PIN. Locks again after 5 minutes away.</T>
                  </View>
                  <Toggle p={p} label="App lock" value={profile?.appLock === true} onChange={(v) => void toggleLock(v)} />
                </View>
                {lockMessage ? <T p={p} v="callout" c="ink2" accessibilityLiveRegion="polite">{lockMessage}</T> : null}
                <T p={p} v="callout" c="ink2">Everything stays on this phone. There is no account, no cloud and no tracking.</T>
              </Card>

              {canChooseFlower ? (
                <Card p={p}>
                  <T p={p} v="headline" style={{ marginBottom: space.xxs }}>App icon</T>
                  <DetailRow p={p} label="Flower" value={flower === 'white' ? 'White' : 'Pink'} mark="arrow" onEdit={() => router.push('/edit-flower')} />
                </Card>
              ) : null}

              <Card p={p} style={{ gap: space.sm }}>
                <T p={p} v="headline">Your data</T>
                <GhostButton p={p} label="Delete everything" tone="danger" onPress={confirmDelete} />
              </Card>

              <T p={p} v="caption" c="ink2" style={{ textAlign: 'center' }}>Jasmine {Constants.expoConfig?.version ?? ''} · Open source</T>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Animated.View>
  );
}
