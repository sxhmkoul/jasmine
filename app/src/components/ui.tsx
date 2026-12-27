import { SymbolView } from 'expo-symbols';
import { type ReactNode, useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, Text as RNText, useColorScheme, useWindowDimensions, View, type PressableProps, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import type { Palette } from '@/theme';
import { radius, space, type } from '@/theme';

type Variant = keyof typeof type;
type ColorKey = 'ink' | 'ink2' | 'cta' | 'onCta' | 'signal' | 'bleed' | 'danger';

export function T({ v = 'body', c = 'ink', p, style, ...rest }: TextProps & { v?: Variant; c?: ColorKey; p: Palette }) {
  return <RNText {...rest} style={[type[v], { color: p[c] }, style]} />;
}

export function Card({ p, style, children }: { p: Palette; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <View style={[{ backgroundColor: p.card, borderRadius: radius.card, padding: space.screen }, style]}>{children}</View>
  );
}

const ICONS = {
  back: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  next: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  up: { ios: 'chevron.up', android: 'keyboard_arrow_up', web: 'keyboard_arrow_up' },
  down: { ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  plus: { ios: 'plus', android: 'add', web: 'add' },
  minus: { ios: 'minus', android: 'remove', web: 'remove' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  lock: { ios: 'lock.fill', android: 'lock', web: 'lock' },
} as const;

/** The phone's own symbol. It stays the size given, because on Android it is text and would grow out of its place at large text sizes. */
export function Icon({ p, name, size = 20, c = 'ink' }: { p: Palette; name: keyof typeof ICONS; size?: number; c?: ColorKey }) {
  const { fontScale } = useWindowDimensions();
  return <SymbolView name={ICONS[name]} size={Platform.OS === 'ios' ? size : size / fontScale} tintColor={p[c]} style={{ width: size, height: size }} />;
}

const PressView = Animated.createAnimatedComponent(Pressable);

/**
 * Darkens at once on touch-down and shrinks to 0.97, before the finger lifts, and eases back after.
 * The shade is there because a finger covers the shrinking. With Reduce Motion on, only the shade is left.
 */
export function Press({ style, children, disabled, onPressIn, onPressOut, ...rest }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const dark = useColorScheme() === 'dark';
  const [down, setDown] = useState(false);
  /** The shade is not drawn until the first touch: a month or a strip has many of these. */
  const [touched, setTouched] = useState(false);
  const { borderRadius, borderWidth } = StyleSheet.flatten(style) ?? {};
  const pressed = down && !disabled;
  const edge = -(borderWidth ?? 0);
  return (
    <PressView
      accessibilityRole="button"
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        setTouched(true);
        setDown(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setDown(false);
        onPressOut?.(e);
      }}
      style={[style, { transform: [{ scale: pressed && !reduceMotion ? 0.97 : 1 }], transitionProperty: 'transform', transitionDuration: 100, transitionTimingFunction: 'ease-out' }]}>
      {children}
      {touched ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: edge,
            right: edge,
            bottom: edge,
            left: edge,
            borderRadius,
            backgroundColor: dark ? '#FFFFFF' : '#000000',
            opacity: pressed ? 0.1 : 0,
            transitionProperty: 'opacity',
            transitionDuration: pressed ? 0 : 150,
          }}
        />
      ) : null}
    </PressView>
  );
}

/** 52px high at normal text size, and taller when large text wraps. */
const button: ViewStyle = { minHeight: 52, borderRadius: 26, paddingVertical: space.sm, paddingHorizontal: space.md, alignItems: 'center', justifyContent: 'center' };

export function PrimaryButton({ p, label, onPress, disabled }: { p: Palette; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      style={{ ...button, backgroundColor: p.cta, opacity: disabled ? 0.5 : 1 }}>
      <T p={p} v="label" c="onCta" style={{ textAlign: 'center' }}>
        {label}
      </T>
    </Press>
  );
}

export function TileButton({ p, label, onPress, accessibilityLabel }: { p: Palette; label: string; onPress: () => void; accessibilityLabel?: string }) {
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={accessibilityLabel ?? label}
      style={{ flex: 1, minHeight: 44, borderRadius: 22, paddingVertical: space.xs, paddingHorizontal: space.sm, backgroundColor: p.tile, borderWidth: 1, borderColor: p.line, alignItems: 'center', justifyContent: 'center' }}>
      <T p={p} v="label" style={{ textAlign: 'center' }}>
        {label}
      </T>
    </Press>
  );
}

export function Stepper({ p, label, value, unit, min, max, step = 1, onChange, disabled }: { p: Palette; label: string; value: number; unit: string; min: number; max: number; step?: number; onChange: (n: number) => void; disabled?: boolean }) {
  const btn = (icon: 'minus' | 'plus', delta: number, off: boolean, name: string) => (
    <Press
      onPress={() => onChange(Math.min(max, Math.max(min, value + delta)))}
      disabled={off || disabled}
      accessibilityLabel={name}
      style={{ width: 44, height: 44, borderRadius: radius.full, backgroundColor: p.tile, alignItems: 'center', justifyContent: 'center', opacity: off || disabled ? 0.4 : 1 }}>
      <Icon p={p} name={icon} size={22} />
    </Press>
  );
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, alignItems: 'center', justifyContent: 'space-between', opacity: disabled ? 0.5 : 1 }}>
      <T p={p} v="body" style={{ flexShrink: 1 }}>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        {btn('minus', -step, value <= min, `Less: ${label}`)}
        <T p={p} v="bodyStrong" style={{ minWidth: 72, textAlign: 'center' }} accessibilityLiveRegion="polite">{unit ? `${value} ${unit}` : value}</T>
        {btn('plus', step, value >= max, `More: ${label}`)}
      </View>
    </View>
  );
}

/** A row or chip the person selects. Selected: chip fill, outline in the button colour and a check mark, never colour alone. */
export function Choice({ p, label, detail, image, selected, onPress, disabled, role = 'checkbox' }: { p: Palette; label: string; detail?: string; image?: ReactNode; selected: boolean; onPress: () => void; disabled?: boolean; /** "radio" where only one of the rows can be chosen, inside `Choices`. */ role?: 'checkbox' | 'radio' }) {
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={role}
      accessibilityState={role === 'radio' ? { selected, disabled } : { checked: selected, disabled }}
      style={{ minHeight: 56, borderRadius: radius.card, paddingHorizontal: space.md, paddingVertical: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: selected ? p.chip : p.card, borderWidth: 1.5, borderColor: selected ? p.cta : 'transparent', opacity: disabled ? 0.5 : 1 }}>
      {image}
      <View style={{ flex: 1 }}>
        <T p={p} v="bodyStrong">{label}</T>
        {detail ? <T p={p} v="callout" c="ink2">{detail}</T> : null}
      </View>
      <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: selected ? p.cta : p.ink2, backgroundColor: selected ? p.cta : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {selected ? <Icon p={p} name="check" size={16} c="onCta" /> : null}
      </View>
    </Press>
  );
}

/** Rows of which one can be chosen. */
export function Choices({ label, children }: { label: string; children: ReactNode }) {
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ gap: space.md }}>{children}</View>;
}

export function GhostButton({ p, label, onPress, tone = 'cta' }: { p: Palette; label: string; onPress: () => void; tone?: 'cta' | 'danger' }) {
  return (
    <Press onPress={onPress} accessibilityLabel={label} style={{ ...button, borderWidth: 1.5, borderColor: p[tone] }}>
      <T p={p} v="label" c={tone === 'danger' ? 'danger' : 'ink'} style={{ textAlign: 'center' }}>{label}</T>
    </Press>
  );
}

/** An on/off switch. Off, the track uses the outline colour so it can be seen on a card. */
export function Toggle({ p, label, value, onChange }: { p: Palette; label: string; value: boolean; onChange: (on: boolean) => void }) {
  // Off, the knob is the lightest colour of the theme, so it stands out from the track in dark mode too.
  const off = useColorScheme() === 'dark' ? p.ink : p.card;
  return <Switch value={value} onValueChange={onChange} trackColor={{ true: p.cta, false: p.line }} ios_backgroundColor={p.line} thumbColor={value ? p.onCta : off} accessibilityLabel={label} />;
}

/** A selectable chip. Selected: chip fill, outline in the button colour and a check mark, never colour alone. */
export function Chip({ p, label, selected, onPress, icon, role = 'checkbox' }: { p: Palette; label: string; selected: boolean; onPress: () => void; icon?: React.ReactNode; role?: 'checkbox' | 'radio' }) {
  return (
    <Press
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={role === 'radio' ? { selected } : { checked: selected }}
      accessibilityLabel={label}
      style={{ minHeight: 44, paddingVertical: space.xs, paddingHorizontal: space.md, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: selected ? p.chip : p.card, borderWidth: selected ? 1.5 : 1, borderColor: selected ? p.cta : p.line }}>
      {icon}
      <T p={p} v="label">{label}</T>
      {selected ? <Icon p={p} name="check" size={16} /> : null}
    </Press>
  );
}
