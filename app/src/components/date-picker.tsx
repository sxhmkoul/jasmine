import { useState } from 'react';
import { View } from 'react-native';

import { parseYmd, toYmd } from '@/domain/dates';
import { radius, space, type Palette } from '@/theme';

import { Card, Press, T } from './ui';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * A month grid for choosing a past or present date. No native module, so it ships without a new build.
 * Dates after `max` cannot be chosen. Weeks start on Monday.
 */
export function DatePicker({ p, value, max, onChange }: { p: Palette; value: string | null; max: string; onChange: (ymd: string) => void }) {
  const [month, setMonth] = useState(() => {
    const d = parseYmd(value ?? max);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => toYmd(new Date(month.getFullYear(), month.getMonth(), i + 1)))];
  while (cells.length % 7) cells.push(null);
  const rows = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const atMax = month.getFullYear() === parseYmd(max).getFullYear() && month.getMonth() === parseYmd(max).getMonth();
  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const nav = (text: string, label: string, onPress: () => void, disabled = false) => (
    <Press onPress={onPress} disabled={disabled} accessibilityLabel={label} style={{ width: 44, height: 44, borderRadius: radius.full, backgroundColor: p.tile, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}>
      <T p={p} v="headline">{text}</T>
    </Press>
  );
  return (
    <Card p={p} style={{ gap: space.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {nav('‹', 'Previous month', () => shift(-1))}
        <T p={p} v="bodyStrong" accessibilityRole="header">{month.toLocaleDateString([], { month: 'long', year: 'numeric' })}</T>
        {nav('›', 'Next month', () => shift(1), atMax)}
      </View>
      <View style={{ flexDirection: 'row' }}>
        {DAYS.map((d, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center' }}>
            <T p={p} v="caption" c="ink2">{d}</T>
          </View>
        ))}
      </View>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {row.map((ymd, i) => {
            if (!ymd) return <View key={i} style={{ flex: 1, height: 44 }} />;
            const future = ymd > max;
            const selected = ymd === value;
            return (
              <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                <Press
                  disabled={future}
                  onPress={() => onChange(ymd)}
                  accessibilityLabel={parseYmd(ymd).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
                  accessibilityState={{ selected, disabled: future }}
                  style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? p.cta : 'transparent', opacity: future ? 0.35 : 1 }}>
                  <T p={p} v="callout" c={selected ? 'onCta' : 'ink'} style={{ fontWeight: selected ? '700' : '400' }}>{parseYmd(ymd).getDate()}</T>
                </Press>
              </View>
            );
          })}
        </View>
      ))}
    </Card>
  );
}

