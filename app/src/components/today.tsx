import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { SymbolView } from 'expo-symbols';
import { Platform, View } from 'react-native';

import { addDays, parseYmd } from '@/domain/dates';
import type { DaySummary } from '@/data/logs';
import type { PillDay } from '@/domain/pill';
import { radius, space, type Palette } from '@/theme';

import { Card, Press, PrimaryButton, T, TileButton } from './ui';

/** Glass on iOS 26, a solid pill with an outline everywhere else (DESIGN.md, "Surfaces and depth"). */
function Pill({ p, children }: { p: Palette; children: React.ReactNode }) {
  const inner = { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingVertical: 6, paddingHorizontal: 12, borderRadius: radius.full } as const;
  if (Platform.OS === 'ios' && isLiquidGlassAvailable()) {
    return (
      <GlassView style={inner} glassEffectStyle="regular">
        {children}
      </GlassView>
    );
  }
  return <View style={[inner, { backgroundColor: p.card, borderWidth: 1, borderColor: p.tile }]}>{children}</View>;
}

export function Header({ p }: { p: Palette }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Pill p={p}>
        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: p.cta, alignItems: 'center', justifyContent: 'center' }}>
          <SymbolView name={{ ios: 'leaf.fill', android: 'spa', web: 'spa' }} size={16} tintColor={p.onCta} />
        </View>
        <T p={p} v="headline" style={{ fontSize: 18, lineHeight: 24 }}>
          Jasmine
        </T>
      </Pill>
      <Pill p={p}>
        <SymbolView name={{ ios: 'lock.fill', android: 'lock', web: 'lock' }} size={14} tintColor={p.ink} />
        <T p={p} v="caption">
          On-device
        </T>
      </Pill>
    </View>
  );
}

const SHORT = { month: 'short', day: 'numeric' } as const;

/** "8–28 Dec", or "29 Dec – 4 Jan" when the range crosses a month. */
function dateRange(from: string, extraDays: number): string {
  const a = parseYmd(from);
  const b = parseYmd(addDays(from, extraDays));
  if (extraDays <= 0) return a.toLocaleDateString([], SHORT);
  return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.toLocaleDateString([], SHORT)}` : `${a.toLocaleDateString([], SHORT)} – ${b.toLocaleDateString([], SHORT)}`;
}

/** Segments in proportion to the schedule, filled up to today. A pack longer than 42 days, or with no break, is one bar. */
export function PackStrip({ p, day, activeDays, breakDays }: { p: Palette; day: Extract<PillDay, { kind: 'active' | 'break' }>; activeDays: number; breakDays: number }) {
  const total = activeDays + breakDays;
  const split = breakDays > 0 && total <= 42;
  const bar = (fraction: number, flex: number) => (
    <View style={{ flex, height: 8, borderRadius: 4, backgroundColor: p.tile, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, fraction)) * 100}%`, height: 8, backgroundColor: p.cta }} />
    </View>
  );
  const label = split
    ? [`Pills · ${dateRange(day.packStart, activeDays - 1)}`, `Break · ${dateRange(addDays(day.packStart, activeDays), breakDays - 1)}`]
    : [`Day ${day.packDay} of ${total}`, ''];
  return (
    <View
      accessible
      accessibilityLabel={`Day ${day.packDay} of ${total} in this pack`}
      style={{ gap: space.xxs }}>
      <View style={{ flexDirection: 'row', gap: space.xxs }}>
        {split ? (
          <>
            {bar(day.kind === 'active' ? day.packDay / activeDays : 1, activeDays)}
            {bar(day.kind === 'break' ? day.dayInPhase / breakDays : 0, breakDays)}
          </>
        ) : (
          bar(day.packDay / total, 1)
        )}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T p={p} v="caption" c="ink2">
          {label[0]}
        </T>
        <T p={p} v="caption" c="ink2">
          {label[1]}
        </T>
      </View>
    </View>
  );
}

export function QuestionCard({ p, weekday, dateLabel, onYes, onNo }: { p: Palette; weekday: string; dateLabel: string; onYes: () => void; onNo: () => void }) {
  return (
    <Card p={p} style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2.5, borderColor: p.signal }} />
        <View style={{ flex: 1 }}>
          <T p={p} v="bodyStrong">
            Did you take {weekday}&apos;s pill?
          </T>
          <T p={p} v="callout" c="ink2">
            {dateLabel} wasn&apos;t marked yet.
          </T>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <TileButton p={p} label="Yes" accessibilityLabel={`Yes, I took ${weekday}'s pill`} onPress={onYes} />
        <TileButton p={p} label="No" accessibilityLabel={`No, I missed ${weekday}'s pill`} onPress={onNo} />
      </View>
    </Card>
  );
}

export function DoseCard({ p, day, activeDays, breakDays, takenAt, undoVisible, onTake, onUndo, onLogFlow }: {
  p: Palette;
  day: PillDay;
  activeDays: number;
  breakDays: number;
  takenAt: Date | null | undefined;
  undoVisible: boolean;
  onTake: () => void;
  onUndo: () => void;
  onLogFlow: () => void;
}) {
  if (day.kind === 'before-start') {
    return (
      <Card p={p} style={{ gap: space.xs }}>
        <T p={p} v="headline">Nothing to take yet</T>
        <T p={p} v="callout" c="ink2">Your first pill is due when the pack starts.</T>
      </Card>
    );
  }
  if (day.kind === 'break') {
    return (
      <Card p={p} style={{ gap: space.xs }}>
        <T p={p} v="headline">Break day {day.dayInPhase} of {breakDays}</T>
        <T p={p} v="callout" c="ink2">No pill today.</T>
        <PrimaryButton p={p} label="Log flow" onPress={onLogFlow} />
      </Card>
    );
  }
  const taken = takenAt !== undefined;
  const time = takenAt ? takenAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : null;
  return (
    <Card p={p} style={{ gap: space.sm }}>
      <View>
        <T p={p} v="headline">Today&apos;s pill</T>
        <T p={p} v="callout" c="ink2">Active pill {day.dayInPhase} of {activeDays}</T>
      </View>
      {taken ? (
        <View style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }} accessibilityLiveRegion="polite">
          <View style={{ flex: 1, height: 52, borderRadius: radius.full, backgroundColor: p.chip, borderWidth: 1.5, borderColor: p.cta, alignItems: 'center', justifyContent: 'center' }}>
            <T p={p} v="label">{time ? `Taken at ${time}` : 'Marked as taken'}</T>
          </View>
          {undoVisible ? (
            <View style={{ width: 96 }}>
              <TileButton p={p} label="Undo" onPress={onUndo} />
            </View>
          ) : null}
        </View>
      ) : (
        <PrimaryButton p={p} label="Take pill" onPress={onTake} />
      )}
    </Card>
  );
}

export function DetailRow({ p, label, value, onEdit }: { p: Palette; label: string; value: string; onEdit?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.xs, minHeight: 44 }}>
      <T p={p} v="callout" c="ink2">{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
        <T p={p} v="label">{value}</T>
        {onEdit ? (
          <Press onPress={onEdit} accessibilityLabel={`Edit ${label.toLowerCase()}`} style={{ minHeight: 44, minWidth: 56, paddingHorizontal: space.sm, borderRadius: radius.full, backgroundColor: p.tile, alignItems: 'center', justifyContent: 'center' }}>
            <T p={p} v="label">Edit</T>
          </Press>
        ) : null}
      </View>
    </View>
  );
}

const FLOW_LABEL = { none: 'None', spotting: 'Spotting', light: 'Light', medium: 'Medium', heavy: 'Heavy' } as const;

/** "Log today": four cards that open the day sheet, each showing today's value or "Tap to log". */
export function LogGrid({ p, summary, periodDay, onOpen }: { p: Palette; summary: DaySummary; periodDay: number | null; onOpen: () => void }) {
  const cells = [
    { title: 'Flow', value: summary.flow ? FLOW_LABEL[summary.flow] : periodDay !== null ? `Period day ${periodDay} · add flow` : null },
    { title: 'How I feel', value: summary.moods.join(', ') || null },
    { title: 'Symptoms', value: summary.symptoms.join(', ') || null },
    { title: 'Note', value: summary.note || null },
  ];
  return (
    <View style={{ gap: space.xs }}>
      <T p={p} v="headline" accessibilityRole="header">Log today</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {cells.map((c) => (
          <Press
            key={c.title}
            onPress={onOpen}
            accessibilityLabel={`${c.title}: ${c.value ?? 'not logged'}`}
            style={{ flexBasis: '47%', flexGrow: 1, minHeight: 88, borderRadius: radius.card, padding: space.md, backgroundColor: p.card, gap: space.xxs }}>
            <T p={p} v="label">{c.title}</T>
            <T p={p} v="callout" c="ink2" numberOfLines={2}>{c.value ?? 'Tap to log'}</T>
          </Press>
        ))}
      </View>
    </View>
  );
}
