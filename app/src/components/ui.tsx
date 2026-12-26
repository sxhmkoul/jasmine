import { type ReactNode } from 'react';
import { Pressable, Switch, Text as RNText, useColorScheme, View, type PressableProps, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';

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

/** Scales to 0.97 on touch-down, before the finger lifts. */
export function Press({ style, onPress, haptic, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; haptic?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      onPress={(e) => {
        if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.(e);
      }}
      style={({ pressed }) => [style, pressed && { transform: [{ scale: 0.97 }] }]}
    />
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
  const btn = (text: string, delta: number, off: boolean, name: string) => (
    <Press
      onPress={() => onChange(Math.min(max, Math.max(min, value + delta)))}
      disabled={off || disabled}
      accessibilityLabel={name}
      style={{ width: 44, height: 44, borderRadius: radius.full, backgroundColor: p.tile, alignItems: 'center', justifyContent: 'center', opacity: off || disabled ? 0.4 : 1 }}>
      <T p={p} v="headline">{text}</T>
    </Press>
  );
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, alignItems: 'center', justifyContent: 'space-between', opacity: disabled ? 0.5 : 1 }}>
      <T p={p} v="body" style={{ flexShrink: 1 }}>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        {btn('−', -step, value <= min, `Less: ${label}`)}
        <T p={p} v="bodyStrong" style={{ minWidth: 72, textAlign: 'center' }} accessibilityLiveRegion="polite">{unit ? `${value} ${unit}` : value}</T>
        {btn('+', step, value >= max, `More: ${label}`)}
      </View>
    </View>
  );
}

/** A row or chip the person selects. Selected: chip fill, outline in the button colour and a check mark, never colour alone. */
export function Choice({ p, label, detail, image, selected, onPress, disabled }: { p: Palette; label: string; detail?: string; image?: ReactNode; selected: boolean; onPress: () => void; disabled?: boolean }) {
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled }}
      style={{ minHeight: 56, borderRadius: radius.card, paddingHorizontal: space.md, paddingVertical: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: selected ? p.chip : p.card, borderWidth: 1.5, borderColor: selected ? p.cta : 'transparent', opacity: disabled ? 0.5 : 1 }}>
      {image}
      <View style={{ flex: 1 }}>
        <T p={p} v="bodyStrong">{label}</T>
        {detail ? <T p={p} v="callout" c="ink2">{detail}</T> : null}
      </View>
      <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: selected ? p.cta : p.ink2, backgroundColor: selected ? p.cta : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {selected ? <T p={p} v="caption" c="onCta" style={{ fontWeight: '800' }}>✓</T> : null}
      </View>
    </Press>
  );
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
      {selected ? <T p={p} v="caption" style={{ fontWeight: '800' }}>✓</T> : null}
    </Press>
  );
}
