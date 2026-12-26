import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { SymbolView } from 'expo-symbols';
import { Platform, useWindowDimensions, View } from 'react-native';

import type { DaySummary } from '@/data/logs';
import { longBreakText, type PillDay } from '@/domain/pill';
import { radius, space, type Palette } from '@/theme';

import { RingMark } from './marks';
import { Note } from './note';
import { PeriodMark } from './period-mark';
import { Card, GhostButton, Press, PrimaryButton, T, TileButton } from './ui';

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
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, justifyContent: 'space-between', alignItems: 'center' }}>
      <Pill p={p}>
        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: p.cta, alignItems: 'center', justifyContent: 'center' }}>
          <RingMark color={p.onCta} size={20} />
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

export function DoseCard({ p, day, activeDays, breakDays, takenAt, skipped, off, undoVisible, onTake, onUndo, onNewPack, onLogFlow, help, children }: {
  p: Palette;
  day: PillDay;
  activeDays: number;
  breakDays: number;
  takenAt: Date | null | undefined;
  skipped: boolean;
  /** Days with no pill so far, when that is more than the pack allows. */
  off: number | null;
  undoVisible: boolean;
  onTake: () => void;
  onUndo: () => void;
  onNewPack: () => void;
  onLogFlow: () => void;
  /** The drawing of the pack, on days with a pill. */
  children?: React.ReactNode;
  /** A way to the steps for a missed pill or a long break. */
  help?: React.ReactNode;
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
  if (day.kind === 'due') {
    return (
      <Card p={p} style={{ gap: space.sm }}>
        <T p={p} v="callout">Start it here on the day you take its first pill.</T>
        {off !== null ? <Note p={p}>{longBreakText(off, breakDays)}</Note> : null}
        {off !== null ? help : null}
        <PrimaryButton p={p} label="Start a new pack" onPress={onNewPack} />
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
          <View style={{ flex: 1, minHeight: 52, borderRadius: 26, padding: space.xs, backgroundColor: p.chip, borderWidth: 1.5, borderColor: p.cta, alignItems: 'center', justifyContent: 'center' }}>
            <T p={p} v="label" style={{ textAlign: 'center' }}>{time ? `Taken at ${time}` : 'Marked as taken'}</T>
          </View>
          {undoVisible ? (
            <View style={{ width: 96 }}>
              <TileButton p={p} label="Undo" onPress={onUndo} />
            </View>
          ) : null}
        </View>
      ) : skipped ? (
        <>
          <View style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }}>
            <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 2.5, borderColor: p.signal }} />
            <T p={p} v="label">Marked as skipped</T>
          </View>
          <GhostButton p={p} label="I took it" onPress={onTake} />
          {help}
        </>
      ) : (
        <PrimaryButton p={p} label="Take pill" onPress={onTake} />
      )}
      {children}
    </Card>
  );
}

export function DetailRow({ p, label, value, onEdit }: { p: Palette; label: string; value: string; onEdit?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.sm, justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.xs, minHeight: 44 }}>
      <T p={p} v="callout" c="ink2">{label}</T>
      <View style={{ flexDirection: 'row', flexShrink: 1, marginStart: 'auto', alignItems: 'center', gap: space.xs }}>
        <T p={p} v="label" style={{ flexShrink: 1 }}>{value}</T>
        {onEdit ? (
          <Press onPress={onEdit} accessibilityLabel={`Edit ${label.toLowerCase()}`} style={{ minHeight: 44, minWidth: 56, paddingHorizontal: space.sm, borderRadius: radius.full, backgroundColor: p.tile, borderWidth: 1, borderColor: p.line, alignItems: 'center', justifyContent: 'center' }}>
            <T p={p} v="label">Edit</T>
          </Press>
        ) : null}
      </View>
    </View>
  );
}

/** Shown from a week before a pack is needed that is not in the drawer yet. */
export function LowStockCard({ p, needBy, onEdit }: { p: Palette; /** The day another pack is needed, or null when that is now. */ needBy: string | null; onEdit: () => void }) {
  return (
    <Card p={p} style={{ gap: space.sm }}>
      <View>
        <T p={p} v="headline">No unopened packs left</T>
        <T p={p} v="callout" c="ink2">{needBy ? `You need another one by ${needBy}.` : 'Your next one is due now.'}</T>
      </View>
      <GhostButton p={p} label="I have more now" onPress={onEdit} />
    </Card>
  );
}

const FLOW_LABEL = { none: 'None', spotting: 'Spotting', light: 'Light', medium: 'Medium', heavy: 'Heavy' } as const;

/** "Log today": four cards that open the day sheet, each showing today's value or "Tap to log". */
export function LogGrid({ p, summary, periodDay, onOpen }: { p: Palette; summary: DaySummary; periodDay: number | null; onOpen: () => void }) {
  const { fontScale } = useWindowDimensions();
  const cells = [
    { title: 'Flow', value: summary.flow ? FLOW_LABEL[summary.flow] : periodDay !== null ? `Period day ${periodDay} · add flow` : null, bleeding: summary.flow ? summary.flow !== 'none' : periodDay !== null },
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
            style={{ flexBasis: fontScale > 1.4 ? '100%' : '47%', flexGrow: 1, minHeight: 88, borderRadius: radius.card, padding: space.md, backgroundColor: p.card, gap: space.xxs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.xs }}>
              <T p={p} v="label" style={{ flexShrink: 1 }}>{c.title}</T>
              {c.bleeding ? <PeriodMark p={p} size={22} /> : null}
            </View>
            <T p={p} v="callout" c="ink2" numberOfLines={2}>{c.value ?? 'Tap to log'}</T>
          </Press>
        ))}
      </View>
    </View>
  );
}

/** Asked when two period starts are far enough apart that one was probably not logged. */
export function GapCard({ p, from, to, days, onAdd, onLong, onLeaveOut }: { p: Palette; from: string; to: string; days: number; onAdd: () => void; onLong: () => void; onLeaveOut: () => void }) {
  return (
    <Card p={p} style={{ gap: space.sm }}>
      <View style={{ gap: space.xxs }}>
        <T p={p} v="bodyStrong">Did you miss logging a period?</T>
        <T p={p} v="callout" c="ink2">
          {from} to {to} is {days} days, much longer than your usual cycle. It is left out of the estimate until you answer.
        </T>
      </View>
      <PrimaryButton p={p} label="Yes, add it" onPress={onAdd} />
      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <TileButton p={p} label="No, long cycle" accessibilityLabel="No, it was one long cycle" onPress={onLong} />
        <TileButton p={p} label="Leave it out" accessibilityLabel="Leave this gap out of the estimate" onPress={onLeaveOut} />
      </View>
    </Card>
  );
}
