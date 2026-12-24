import { Platform, useColorScheme, type TextStyle } from 'react-native';

import type { Phase } from '@/domain/pill';

import { palettes, type Palette } from './palette';

export type { Palette };

export function usePalette(phase: Phase): Palette {
  const scheme = useColorScheme();
  return palettes[phase][scheme === 'dark' ? 'dark' : 'light'];
}

type Weight = 400 | 500 | 600 | 700 | 800;

/**
 * Allo is registered by the expo-font config plugin (see app.json).
 * Android: family "Allo" with a font weight. iOS: one family per file, named by PostScript name.
 */
const IOS_NAMES: Record<Weight, string> = {
  400: 'Allo-Regular',
  500: 'Allo-Medium',
  600: 'Allo-SemiBold',
  700: 'Allo-Bold',
  800: 'Allo-ExtraBold',
};

export function allo(weight: Weight): TextStyle {
  if (Platform.OS === 'ios') return { fontFamily: IOS_NAMES[weight] };
  return { fontFamily: 'Allo', fontWeight: String(weight) as TextStyle['fontWeight'] };
}

export const type = {
  display: { ...allo(800), fontSize: 52, lineHeight: 56, letterSpacing: -1.5 },
  title: { ...allo(800), fontSize: 34, lineHeight: 40, letterSpacing: -0.75 },
  headline: { ...allo(700), fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  body: { ...allo(400), fontSize: 17, lineHeight: 24 },
  bodyStrong: { ...allo(600), fontSize: 17, lineHeight: 24 },
  callout: { ...allo(400), fontSize: 15, lineHeight: 20, fontVariant: ['tabular-nums'] },
  label: { ...allo(600), fontSize: 15, lineHeight: 20 },
  caption: { ...allo(500), fontSize: 13, lineHeight: 18, letterSpacing: 0.1, fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;

export const radius = { input: 12, card: 24, sheet: 32, full: 999 } as const;
export const space = { xxs: 4, xs: 8, sm: 12, md: 16, screen: 20, lg: 24, xl: 32, xxl: 40 } as const;
