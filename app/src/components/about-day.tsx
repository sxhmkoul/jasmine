import { View } from 'react-native';

import { parseYmd } from '@/domain/dates';
import type { Fact } from '@/domain/leaflet';
import { space, type Palette } from '@/theme';

import { Card, T } from './ui';

export type EarlierDay = { date: string; text: string | null };

export function FactText({ p, fact }: { p: Palette; fact: Fact }) {
  return (
    <View style={{ gap: space.xxs }}>
      <T p={p} v="callout">{fact.text}</T>
      <T p={p} v="caption" c="ink2">{fact.source}</T>
    </View>
  );
}

/**
 * What is known about a day of the pack or cycle: what the leaflet says, and what was logged on the same day before.
 * Nothing is guessed. Without a fact or an earlier pack there is no card.
 */
export function AboutDay({ p, title, facts, earlier, unit }: { p: Palette; title: string; facts: readonly Fact[]; earlier: readonly EarlierDay[]; unit: 'pack' | 'cycle' }) {
  if (!facts.length && !earlier.length) return null;
  const logged = earlier.filter((x) => x.text !== null);
  const units = earlier.length === 1 ? `the ${unit} before` : `your last ${earlier.length} ${unit}s`;
  return (
    <Card p={p} style={{ gap: space.sm }}>
      <T p={p} v="headline" accessibilityRole="header">{title}</T>
      {facts.map((f) => <FactText key={f.text} p={p} fact={f} />)}
      {earlier.length ? (
        <View style={{ gap: space.xs }}>
          {logged.length ? <T p={p} v="label">What you logged before</T> : <T p={p} v="callout" c="ink2">Nothing logged on this day in {units}.</T>}
          {logged.map((x) => (
            <View key={x.date} accessible style={{ flexDirection: 'row', gap: space.sm }}>
              <T p={p} v="callout" c="ink2" style={{ minWidth: 56 }}>{parseYmd(x.date).toLocaleDateString([], { month: 'short', day: 'numeric' })}</T>
              <T p={p} v="callout" style={{ flex: 1 }}>{x.text}</T>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}
