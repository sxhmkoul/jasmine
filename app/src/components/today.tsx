import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Platform, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';

import type { DaySummary } from '@/data/logs';
import { longBreakText, type PillDay } from '@/domain/pill';
import { radius, space, type Palette } from '@/theme';

import { FlowerMark } from './marks';
import { Note } from './note';
import { PeriodMark } from './period-mark';
import { Card, GhostButton, Icon, Press, PrimaryButton, T, TileButton } from './ui';

const FADE_OUT = { from: { opacity: 1 }, to: { opacity: 0 } };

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
          <FlowerMark color={p.onCta} size={20} />
        </View>
        <T p={p} v="headline" style={{ fontSize: 18, lineHeight: 24 }}>
          Jasmine
        </T>
      </Pill>
      {/* A fact, not a button, so it has no button shape. */}
      <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon p={p} name="lock" size={16} c="ink2" />
        <T p={p} v="caption" c="ink2">On-device</T>
      </View>
    </View>
  );
}

/**
 * What was just recorded, in the place of the button that recorded it, with a way back.
 * `from` is the colour of a solid button that was there: it fades away and uncovers the words.
 */
export function Marked({ p, label, onUndo, from, height = 52 }: { p: Palette; label: string; /** Null when it is too late to undo here. */ onUndo: (() => void) | null; from?: string; height?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }} accessibilityLiveRegion="polite">
      <View style={{ flex: 1, minHeight: height, borderRadius: height / 2, padding: space.xs, backgroundColor: p.chip, borderWidth: 1.5, borderColor: p.cta, alignItems: 'center', justifyContent: 'center' }}>
        <T p={p} v="label" style={{ textAlign: 'center' }}>{label}</T>
        {from && onUndo ? (
          <Animated.View
            pointerEvents="none"
            style={{ position: 'absolute', top: -1.5, right: -1.5, bottom: -1.5, left: -1.5, borderRadius: height / 2, backgroundColor: from, opacity: 0, animationName: FADE_OUT, animationDuration: 200, animationTimingFunction: 'ease-out' }}
          />
        ) : null}
      </View>
      {onUndo ? (
        <View style={{ width: 96 }}>
          <TileButton p={p} label="Undo" onPress={onUndo} />
        </View>
      ) : null}
    </View>
  );
}

/** Asks about yesterday's pill. The answer takes the place of the buttons, so nothing below it moves. */
export function QuestionCard({ p, weekday, dateLabel, answer, onYes, onNo, onUndo }: { p: Palette; weekday: string; dateLabel: string; answer: 'taken' | 'skipped' | null; onYes: () => void; onNo: () => void; onUndo: () => void }) {
  return (
    <Card p={p} style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2.5, borderColor: p.signal }} />
        <View style={{ flex: 1 }}>
          <T p={p} v="bodyStrong">
            Did you take {weekday}&apos;s pill?
          </T>
          <T p={p} v="callout" c="ink2">
            {answer ? dateLabel : `${dateLabel} wasn’t marked yet.`}
          </T>
        </View>
      </View>
      {answer ? (
        <Marked p={p} label={answer === 'taken' ? 'Marked as taken' : 'Marked as skipped'} onUndo={onUndo} height={44} />
      ) : (
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          <TileButton p={p} label="Yes" accessibilityLabel={`Yes, I took ${weekday}'s pill`} onPress={onYes} />
          <TileButton p={p} label="No" accessibilityLabel={`No, I missed ${weekday}'s pill`} onPress={onNo} />
        </View>
      )}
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
        <Marked p={p} label={time ? `Taken at ${time}` : 'Marked as taken'} onUndo={undoVisible ? onUndo : null} from={p.cta} />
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

/** A label and its value. With `onEdit` the whole row opens the screen that changes it: marked with "Edit" among plain rows, or with an arrow in a list of settings. */
export function DetailRow({ p, label, value, onEdit, mark = 'edit' }: { p: Palette; label: string; value: string; onEdit?: () => void; mark?: 'edit' | 'arrow' }) {
  const row = { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.sm, justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.xs, minHeight: 44 } as const;
  const inside = (
    <>
      <T p={p} v="callout" c="ink2">{label}</T>
      <View style={{ flexDirection: 'row', flexShrink: 1, marginStart: 'auto', alignItems: 'center', gap: mark === 'arrow' ? space.xxs : space.xs }}>
        <T p={p} v="label" style={{ flexShrink: 1 }}>{value}</T>
        {!onEdit ? null : mark === 'arrow' ? (
          <Icon p={p} name="next" size={20} c="ink2" />
        ) : (
          <View style={{ minHeight: 32, paddingHorizontal: space.sm, borderRadius: radius.full, backgroundColor: p.tile, borderWidth: 1, borderColor: p.line, alignItems: 'center', justifyContent: 'center' }}>
            <T p={p} v="label">Edit</T>
          </View>
        )}
      </View>
    </>
  );
  if (!onEdit) return <View style={row}>{inside}</View>;
  return (
    <Press onPress={onEdit} accessibilityLabel={`${label}, ${value}`} accessibilityHint="Opens a screen to change it" style={{ ...row, minHeight: 48, marginHorizontal: -space.xs, paddingHorizontal: space.xs, borderRadius: radius.input }}>
      {inside}
    </Press>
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

/** The parts of the day sheet it can open at. */
export type DayPart = 'flow' | 'feel' | 'symptoms' | 'note';

/** "Log today": four cards that open the day sheet at their own part, each showing today's value or "Tap to log". */
export function LogGrid({ p, summary, periodDay, onOpen }: { p: Palette; summary: DaySummary; periodDay: number | null; onOpen: (part: DayPart) => void }) {
  const { fontScale } = useWindowDimensions();
  const cells: { part: DayPart; title: string; value: string | null; bleeding?: boolean }[] = [
    { part: 'flow', title: 'Flow', value: summary.flow ? FLOW_LABEL[summary.flow] : periodDay !== null ? `Period day ${periodDay} · add flow` : null, bleeding: summary.flow ? summary.flow !== 'none' : periodDay !== null },
    { part: 'feel', title: 'How I feel', value: summary.moods.join(', ') || null },
    { part: 'symptoms', title: 'Symptoms', value: summary.symptoms.join(', ') || null },
    { part: 'note', title: 'Note', value: summary.note || null },
  ];
  return (
    <View style={{ gap: space.xs }}>
      <T p={p} v="headline" accessibilityRole="header">Log today</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {cells.map((c) => (
          <Press
            key={c.title}
            onPress={() => onOpen(c.part)}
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
