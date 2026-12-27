import * as LocalAuthentication from 'expo-local-authentication';
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Keyboard, Platform, View } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';

import { useProfile } from '@/db/provider';
import { space, usePalette } from '@/theme';

import { useOpening } from './opening';
import { PrimaryButton, T } from './ui';

/**
 * iOS presents sheets above the app's root view, so a cover inside that view would leave an open sheet readable.
 * There the cover goes in an overlay on the window itself. Android draws sheets inside the root view.
 * When the app starts no sheet is open, and an overlay would hide the opening flower.
 */
const Over = Platform.OS === 'ios' ? FullWindowOverlay : Fragment;

/** The app locks again after this long in the background. */
const RELOCK_AFTER_MS = 5 * 60 * 1000;

/**
 * Covers the app until the person unlocks it with their fingerprint, face or phone PIN, when app lock is on.
 * Locked at launch and after 5 minutes in the background. The prompt itself backgrounds the app briefly, so changes
 * in app state while it is open are ignored.
 */
export function LockGate({ children }: { children: ReactNode }) {
  const { profile } = useProfile();
  const enabled = profile?.appLock === true;
  const [locked, setLocked] = useState(enabled);
  const [starting, setStarting] = useState(enabled);
  const { opened } = useOpening();
  const [failed, setFailed] = useState(false);
  const prompting = useRef(false);
  const leftAt = useRef<number | null>(null);
  const p = usePalette('still');

  const unlock = useCallback(async () => {
    if (prompting.current) return;
    prompting.current = true;
    setFailed(false);
    try {
      const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Jasmine' });
      if (result.success) {
        setLocked(false);
        setStarting(false);
      } else setFailed(true);
    } finally {
      prompting.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (prompting.current) return;
      if (state === 'background') leftAt.current = Date.now();
      else if (state === 'active' && leftAt.current !== null) {
        if (Date.now() - leftAt.current >= RELOCK_AFTER_MS) {
          Keyboard.dismiss();
          setLocked(true);
        }
        leftAt.current = null;
      }
    });
    return () => sub.remove();
  }, [enabled]);

  useEffect(() => {
    // The prompt waits for the flower, or it would cover it.
    if (enabled && locked && opened) void unlock();
  }, [enabled, locked, opened, unlock]);

  const covered = enabled && locked;
  const Cover = starting ? Fragment : Over;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={covered}>
        {children}
      </View>
      {covered ? (
        <Cover>
          <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: p.bg, alignItems: 'center', justifyContent: 'center', padding: space.screen, gap: space.md }}>
            <T p={p} v="title" accessibilityRole="header" style={{ textAlign: 'center' }}>Jasmine is locked</T>
            {failed ? <T p={p} v="body" c="ink2" style={{ textAlign: 'center' }}>That did not work. Try again.</T> : null}
            <View style={{ width: '100%', maxWidth: 320 }}>
              <PrimaryButton p={p} label="Unlock" onPress={() => void unlock()} />
            </View>
          </View>
        </Cover>
      ) : null}
    </View>
  );
}
