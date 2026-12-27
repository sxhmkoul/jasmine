import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, useColorScheme, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { getFlower, hasOpening } from '@/flower';
import { palettes } from '@/theme/palette';

import { flowerPictures } from './flower-pictures';

/** As wide as the bud's picture on the start screen (`imageWidth` in app.json), so nothing jumps when this takes over. */
const SIZE = 214;
/** All the moments of opening are in one picture, row by row (design/pill-art/flower.cjs). */
const COUNT = 30;
const ACROSS = 5;
const LAST = COUNT - 1;
const OPENING_MS = 1050;
const HOLD_MS = 250;
const FADE_MS = 270;
/** If the pictures are not there by now, the app opens without them. */
const GIVE_UP_MS = 1500;
/** Behind the white flower, in dark mode too. The start screen has the same green (modules/ring, colors.xml). */
const LEAF = '#2F6B4A';

const OpeningContext = createContext({ opened: true, ready: () => {} });

/** `opened` once the flower is gone. `ready` says that the first screen can be shown. */
export const useOpening = () => useContext(OpeningContext);

/** The flower opens once each time the app starts, not when it comes back from the background. */
let played = false;

/**
 * Jasmine's flower opening while the app starts. It carries on from the bud on the start screen, then fades to the first screen.
 * A tap skips it. With reduced motion the start screen simply fades.
 */
export function Opening({ children }: { children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const [plays] = useState(() => hasOpening && !played && !reduceMotion);
  const [loaded, setLoaded] = useState(false);
  const [bloomed, setBloomed] = useState(!plays);
  const [isReady, setReady] = useState(false);
  const [opened, setOpened] = useState(!plays);
  const ready = useCallback(() => setReady(true), []);
  const value = useMemo(() => ({ opened, ready }), [opened, ready]);

  useEffect(() => { played = true; }, []);
  // The start screen goes as soon as there is something to take its place.
  const leaving = bloomed && isReady;
  const next = plays && loaded ? 'flower' : leaving ? 'app' : null;
  useEffect(() => {
    if (!next) return;
    SplashScreen.setOptions(next === 'flower' && !startsPink() ? { duration: 0, fade: false } : { duration: 200, fade: true });
    SplashScreen.hide();
  }, [next]);

  return (
    <OpeningContext value={value}>
      <View style={{ flex: 1 }}>
        {children}
        {opened ? null : <Bloom leaving={leaving} setLoaded={setLoaded} setBloomed={setBloomed} setOpened={setOpened} />}
      </View>
    </OpeningContext>
  );
}

/** Before Android 12 the start screen is pink and cream whatever was chosen, so there it fades to the white flower. */
const startsPink = () => Platform.OS === 'android' && Platform.Version < 31 && getFlower() === 'white';

type Set = (value: true) => void;

function Bloom({ leaving, setLoaded, setBloomed, setOpened }: { leaving: boolean; setLoaded: Set; setBloomed: Set; setOpened: Set }) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [flower] = useState(getFlower);
  const [pictures] = useState(() => flowerPictures(flower));
  const [waiting, setWaiting] = useState(3);
  const moment = useSharedValue(0);
  const gone = useSharedValue(0);
  const loaded = waiting <= 0;

  useEffect(() => {
    if (!loaded) {
      const t = setTimeout(() => setBloomed(true), GIVE_UP_MS);
      return () => clearTimeout(t);
    }
    setLoaded(true);
    moment.set(withTiming(LAST, { duration: OPENING_MS, easing: Easing.linear }, () => scheduleOnRN(setBloomed, true)));
  }, [loaded, moment, setLoaded, setBloomed]);

  useEffect(() => {
    if (!leaving) return;
    // The open flower stays for a moment. After a tap it does not.
    const fade = withTiming(1, { duration: FADE_MS, easing: Easing.inOut(Easing.quad) }, () => scheduleOnRN(setOpened, true));
    gone.set(moment.get() === LAST ? withDelay(HOLD_MS, fade) : fade);
  }, [leaving, gone, moment, setOpened]);

  const page = useAnimatedStyle(() => ({ opacity: 1 - gone.get() }));
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.1 * gone.get() }] }));
  const bud = useAnimatedStyle(() => ({ opacity: Math.round(moment.get()) === 0 ? 1 : 0 }));
  const open = useAnimatedStyle(() => ({ opacity: Math.round(moment.get()) === LAST ? 1 : 0 }));
  const moving = useAnimatedStyle(() => {
    const i = Math.round(moment.get());
    return { opacity: i > 0 && i < LAST ? 1 : 0, transform: [{ translateX: -(i % ACROSS) * SIZE }, { translateY: -Math.floor(i / ACROSS) * SIZE }] };
  });
  const one = { onLoad: () => setWaiting((n) => n - 1), fadeDuration: 0 } as const;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: flower === 'white' ? LEAF : palettes.still[scheme].bg }, page]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {flower === 'white' ? <StatusBar style="light" /> : null}
      <Pressable accessible={false} onPress={() => setBloomed(true)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ width: SIZE, height: SIZE, overflow: 'hidden' }, grow]}>
          <Animated.Image {...one} source={pictures.bud} style={[styles.picture, bud]} />
          {/* "none" keeps Android from halving a picture this large. */}
          <Animated.Image {...one} source={pictures.moments} resizeMethod="none" style={[styles.moments, moving]} />
          <Animated.Image {...one} source={pictures.open} style={[styles.picture, open]} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  picture: { position: 'absolute', width: SIZE, height: SIZE },
  moments: { position: 'absolute', width: ACROSS * SIZE, height: (COUNT / ACROSS) * SIZE },
});
