import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { DatePicker } from '@/components/date-picker';
import { Note } from '@/components/note';
import { Step } from '@/components/step';
import { Card, GhostButton, PrimaryButton, T } from '@/components/ui';
import { getActivePill, getLastTaken, startPack, type ActivePill } from '@/data/pill';
import { syncReminder } from '@/data/reminder';
import { useDb } from '@/db/provider';
import { addDays, toYmd } from '@/domain/dates';
import { longBreak, longBreakText, pillDay } from '@/domain/pill';
import { allTheSame } from '@/domain/pills';
import { usePalette } from '@/theme';

/** Start a pack on the day its first pill is really taken: on time, late, or straight after the last one. */
export default function NewPack() {
  const db = useDb();
  const router = useRouter();
  const today = toYmd(new Date());
  const [pill, setPill] = useState<ActivePill | null>(null);
  const [date, setDate] = useState(today);
  const [off, setOff] = useState<number | null>(null);

  useEffect(() => { void getActivePill(db).then(setPill); }, [db]);
  useEffect(() => {
    if (pill) void getLastTaken(db, pill, date).then((last) => setOff(longBreak(pill.schedule, last, date)));
  }, [db, pill, date]);

  const now = pill ? pillDay(pill.schedule, date) : null;
  const p = usePalette(now && now.kind !== 'before-start' ? now.phase : 'still');
  if (!pill || !now) return null;
  const { packs, activeDays } = pill.schedule;
  const startedToday = packs[packs.length - 1] === today;
  const leftInPack = now.kind === 'active' ? activeDays - now.dayInPhase + 1 : 0;

  async function save() {
    if (!pill) return;
    // A past first pill is known to be taken. Today's still has its own button, with the time.
    await startPack(db, pill, date, date < today ? { at: null } : undefined);
    await syncReminder(db);
    router.back();
  }

  return (
    <Step
      title="Start a new pack"
      tint={now.kind === 'before-start' ? 'still' : now.phase}
      lead={startedToday ? 'You already started a pack today.' : `Choose the day you take its first pill.${allTheSame(pill.brand) ? ' It can come from any pocket.' : ''}`}
      footer={() => (
        <>
          <PrimaryButton p={p} label={date === today ? 'Start it today' : 'Start it on this day'} disabled={startedToday} onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      {off !== null ? (
        <Card p={p}>
          <Note p={p}>{longBreakText(off, pill.schedule.breakDays)}</Note>
        </Card>
      ) : null}
      {startedToday ? null : <DatePicker p={p} value={date} min={addDays(packs[packs.length - 1], 1)} max={today} onChange={setDate} />}
      {!startedToday && leftInPack > 0 ? (
        <T p={p} v="callout" c="ink2">The pack you are on has {leftInPack} {leftInPack === 1 ? 'day' : 'days'} of pills to go. Jasmine counts from the new pack instead.</T>
      ) : null}
      {!startedToday && date < today ? <T p={p} v="callout" c="ink2">That day’s pill is marked as taken.</T> : null}
    </Step>
  );
}
