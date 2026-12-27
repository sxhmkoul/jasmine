import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Alert, TextInput, View } from 'react-native';

import { AboutDay, type EarlierDay } from '@/components/about-day';
import { HelpButton } from '@/components/help-button';
import { Note } from '@/components/note';
import { PeriodMarks } from '@/components/period-mark';
import { PillPicture } from '@/components/pill-picture';
import { Step, type Scroller } from '@/components/step';
import { formatTime, timeOf, TimeRow, type TimeOfDay } from '@/components/time-field';
import type { DayPart } from '@/components/today';
import { Chip, GhostButton, Icon, PrimaryButton, T } from '@/components/ui';
import { addCustomSymptom, getDayLog, getDaySummary, getSymptoms, saveDayLog, type DaySummary, type Symptom } from '@/data/logs';
import { getActivePill, getDoses, markDose, setDoseTime, undoDose, type ActivePill, type Dose } from '@/data/pill';
import { getPeriods, undoPeriod } from '@/data/profile';
import { useDb, useProfile } from '@/db/provider';
import { cycleDay, type Flow } from '@/domain/cycle';
import { parseYmd, toYmd } from '@/domain/dates';
import { bleedFact, dayFact, type Fact } from '@/domain/leaflet';
import { todayPhase } from '@/domain/phase';
import { pillDay, type Phase } from '@/domain/pill';
import { lookOf } from '@/domain/pills';
import { sameDayOfCycle, sameDayOfPack } from '@/domain/same-day';
import { radius, space, type, usePalette, type Palette } from '@/theme';
import { useDiscardGuard } from '@/use-discard-guard';

/** The amount is shown by how many drops there are; spotting is one small one. */
const FLOWS: { key: Flow; label: string; drops: number; size: number }[] = [
  { key: 'none', label: 'None', drops: 0, size: 0 },
  { key: 'spotting', label: 'Spotting', drops: 1, size: 11 },
  { key: 'light', label: 'Light', drops: 1, size: 20 },
  { key: 'medium', label: 'Medium', drops: 2, size: 20 },
  { key: 'heavy', label: 'Heavy', drops: 3, size: 20 },
];

function FlowIcon({ p, drops, size }: { p: Palette; drops: number; size: number }) {
  if (!drops) return <Icon p={p} name="minus" size={14} />;
  return <PeriodMarks p={p} count={drops} size={size} />;
}

/** How many earlier packs or cycles a day looks back on. */
const EARLIER = 6;
/** Past this many days, "day 40 of your cycle" says more about a period not logged than about the day. */
const LONGEST_CYCLE = 60;

function described(s: DaySummary, dose: Dose['status'] | undefined): string | null {
  const flow = FLOWS.find((f) => f.key === s.flow);
  const parts = [dose === 'skipped' ? 'Pill missed' : null, flow && flow.key !== 'none' ? (flow.key === 'spotting' ? 'Spotting' : `${flow.label} flow`) : null, ...s.symptoms, ...s.moods, s.note ? `“${s.note}”` : null].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

const row = { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs } as const;

/** `scroll` is given to the part the sheet opens at, which then moves itself to the top once. */
function Section({ p, title, scroll, children }: { p: Palette; title: string; scroll?: RefObject<Scroller | null>; children: React.ReactNode }) {
  const landed = useRef(false);
  return (
    <View
      onLayout={(e) => {
        if (!scroll || landed.current) return;
        landed.current = true;
        scroll.current?.scrollTo({ y: e.nativeEvent.layout.y - space.md, animated: false });
      }}
      style={{ gap: space.xs, marginTop: space.xs }}>
      <T p={p} v="headline" accessibilityRole="header">{title}</T>
      {children}
    </View>
  );
}

/** What the sheet opened with, to tell whether anything has changed since. */
type Saved = { flow: Flow | null; symptomIds: number[]; note: string; time: TimeOfDay | null };

/** The day sheet: the pill, flow, how she feels, symptoms and a note for one day, past or present, and what is known about that day. */
export default function DaySheet() {
  const db = useDb();
  const router = useRouter();
  const { profile } = useProfile();
  const [tint, setTint] = useState<Phase>('still');
  const p = usePalette(tint);
  const params = useLocalSearchParams<{ date?: string; part?: DayPart }>();
  const today = toYmd(new Date());
  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) && params.date <= today ? params.date : today;

  const [options, setOptions] = useState<Symptom[]>([]);
  const [flow, setFlow] = useState<Flow | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [note, setNote] = useState('');
  const [custom, setCustom] = useState('');
  const [pill, setPill] = useState<ActivePill | null>(null);
  const [dose, setDose] = useState<'taken' | 'skipped' | null>(null);
  const [saved, setSaved] = useState<Dose | null>(null);
  const [time, setTime] = useState<TimeOfDay | null>(null);
  const [earlier, setEarlier] = useState<EarlierDay[]>([]);
  const [cycle, setCycle] = useState<number | null>(null);
  const [was, setWas] = useState<Saved | null>(null);
  const [startsPeriod, setStartsPeriod] = useState(false);

  useEffect(() => {
    void (async () => {
      const [list, log, active, doses, periodList] = await Promise.all([getSymptoms(db), getDayLog(db, date), getActivePill(db), getDoses(db, date, date), getPeriods(db)]);
      const last = periodList.at(-1);
      setTint(todayPhase({ schedule: active?.schedule ?? null, lastPeriodStart: last?.startDate ?? null, periodLength: last?.lengthDays ?? profile?.periodLength ?? null, today: toYmd(new Date()) }));
      setStartsPeriod(periodList.some((x) => x.startDate === date));
      setPill(active);
      setDose(doses[0]?.status ?? null);
      setSaved(doses[0] ?? null);
      setTime(timeOf(doses[0]?.takenAt ?? null));
      const starts = periodList.map((x) => x.startDate);
      const begun = starts.findLast((x) => x <= date);
      const n = !active && begun ? cycleDay(begun, date) : null;
      setCycle(n !== null && n <= LONGEST_CYCLE ? n : null);
      const same = active ? sameDayOfPack(active.schedule, date, EARLIER) : sameDayOfCycle(starts, date, EARLIER);
      setEarlier(await Promise.all(same.map(async (x) => ({ date: x.date, text: described(await getDaySummary(db, x.date), (await getDoses(db, x.date, x.date))[0]?.status) }))));
      setOptions(list);
      setFlow(log.flow);
      setPicked(log.symptomIds);
      setNote(log.note);
      setWas({ ...log, time: timeOf(doses[0]?.takenAt ?? null) });
    })();
  }, [db, date, profile?.periodLength]);

  const changed =
    was !== null &&
    (flow !== was.flow ||
      note !== was.note ||
      custom.trim() !== '' ||
      dose !== (saved?.status ?? null) ||
      time?.hour !== was.time?.hour ||
      time?.minute !== was.time?.minute ||
      picked.length !== was.symptomIds.length ||
      picked.some((id) => !was.symptomIds.includes(id)));
  const leave = useDiscardGuard(changed);

  const scroll = useRef<Scroller>(null);

  const toggle = (id: number) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  async function addOwn() {
    const id = await addCustomSymptom(db, custom);
    if (id === null) return;
    setOptions(await getSymptoms(db));
    setPicked((cur) => (cur.includes(id) ? cur : [...cur, id]));
    setCustom('');
  }

  /** The chosen time as a moment. A pill taken after midnight for the day before keeps its real day. */
  function takenAt(): Date | null {
    if (!time) return dose === 'taken' && saved?.status !== 'taken' && date === today ? new Date() : null;
    const at = saved?.takenAt ? new Date(saved.takenAt) : parseYmd(date);
    if (saved?.takenAt && at.getHours() === time.hour && at.getMinutes() === time.minute) return at;
    at.setHours(time.hour, time.minute, 0, 0);
    return at;
  }
  const notYet = dose === 'taken' && time !== null && takenAt()! > new Date();

  async function save() {
    // One typed but not added yet counts too.
    const own = await addCustomSymptom(db, custom);
    await saveDayLog(db, date, { flow, note, symptomIds: own === null || picked.includes(own) ? picked : [...picked, own] });
    if (pill) {
      const at = dose === 'taken' ? takenAt() : null;
      if (dose === null) {
        if (saved) await undoDose(db, date);
      } else if (dose !== saved?.status) await markDose(db, pill, date, dose, at);
      else if (dose === 'taken' && at?.getTime() !== saved.takenAt?.getTime()) await setDoseTime(db, date, at);
    }
    leave();
  }

  function confirmRemovePeriod() {
    Alert.alert('Remove this period?', 'Jasmine forgets that a period started on this day. Flow, symptoms and notes you logged are kept.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => void undoPeriod(db, date).then(() => (changed ? setStartsPeriod(false) : leave())) },
    ]);
  }

  if (!was) return null;
  const heading = date === today ? 'Today' : parseYmd(date).toLocaleDateString([], { weekday: 'long' });
  const moods = options.filter((o) => o.category === 'mood');
  const body = options.filter((o) => o.category !== 'mood');
  const place = pill && pillDay(pill.schedule, date);
  const inPack = place && (place.kind === 'active' || place.kind === 'break') ? place : null;
  const bled = flow !== null && flow !== 'none';
  const facts = pill && inPack ? [bled ? bleedFact(pill.brand, inPack) : null, dayFact(pill.brand, profile?.country ?? null, inPack)].filter((x): x is Fact => x !== null) : [];
  const full = parseYmd(date).toLocaleDateString([], { ...(date === today ? { weekday: 'short', month: 'short' } : { month: 'long' }), day: 'numeric', ...(date.slice(0, 4) === today.slice(0, 4) ? null : { year: 'numeric' }) });
  const position = inPack ? `Day ${inPack.packDay} of your pack` : cycle !== null ? `Day ${cycle} of your cycle` : null;
  const [hour, minute] = (profile?.reminderTime ?? '20:00').split(':').map(Number);

  return (
    <Step
      title={heading}
      tint={tint}
      scroll={scroll}
      lead={position ? `${full} · ${position}` : full}
      footer={() => (
        <>
          <PrimaryButton p={p} label="Save entry" disabled={notYet} onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      {place?.kind === 'due' ? (
        <Section p={p} title="Pill">
          <T p={p} v="callout" c="ink2">No pack was in use on this day. If you started one, add it with “Start a new pack” on Today.</T>
        </Section>
      ) : null}

      {pill && inPack?.kind === 'active' ? (
        <Section p={p} title="Pill">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ width: 64, height: 64, borderRadius: radius.full, borderWidth: 3, borderColor: dose === 'skipped' ? p.signal : p.cta, backgroundColor: p.card, alignItems: 'center', justifyContent: 'center' }}>
              {dose === 'taken' ? <PillPicture look={lookOf(pill.brand)} size={46} /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <T p={p} v="bodyStrong">{dose === 'taken' ? (time ? `Taken at ${formatTime(time)}` : 'Taken') : dose === 'skipped' ? 'Skipped' : 'Not marked yet'}</T>
              <T p={p} v="callout" c="ink2">Pill {inPack.dayInPhase} of {pill.schedule.activeDays}</T>
            </View>
          </View>
          <View style={row} accessibilityRole="radiogroup">
            <Chip p={p} role="radio" label="Taken" selected={dose === 'taken'} onPress={() => setDose(dose === 'taken' ? null : 'taken')} />
            <Chip p={p} role="radio" label="Skipped" selected={dose === 'skipped'} onPress={() => setDose(dose === 'skipped' ? null : 'skipped')} />
          </View>
          {dose === 'taken' ? <TimeRow p={p} label="Time taken" value={time} start={{ hour, minute }} onChange={setTime} /> : null}
          {dose === 'skipped' ? <HelpButton p={p} brand={pill.brand} country={profile?.country ?? null} id="missed-one" label="What to do about a missed pill" /> : null}
          {notYet ? <Note p={p}>That time has not come yet today. Choose an earlier one.</Note> : null}
        </Section>
      ) : null}

      <AboutDay p={p} title={`About day ${inPack ? inPack.packDay : cycle}`} facts={facts} earlier={earlier} unit={pill ? 'pack' : 'cycle'} />

      {startsPeriod ? (
        <Section p={p} title="Period">
          <T p={p} v="callout" c="ink2">A period started on this day.</T>
          <GhostButton p={p} label="Remove this period" onPress={confirmRemovePeriod} />
        </Section>
      ) : null}

      <Section p={p} title="Flow" scroll={params.part === 'flow' ? scroll : undefined}>
        <View style={row} accessibilityRole="radiogroup">
          {FLOWS.map((f) => (
            <Chip
              key={f.key}
              p={p}
              role="radio"
              label={f.label}
              selected={flow === f.key}
              onPress={() => setFlow(flow === f.key ? null : f.key)}
              icon={<FlowIcon p={p} drops={f.drops} size={f.size} />}
            />
          ))}
        </View>
      </Section>

      <Section p={p} title="How I feel" scroll={params.part === 'feel' ? scroll : undefined}>
        <View style={row}>
          {moods.map((m) => (
            <Chip key={m.id} p={p} label={m.name} selected={picked.includes(m.id)} onPress={() => toggle(m.id)} />
          ))}
        </View>
      </Section>

      <Section p={p} title="Symptoms" scroll={params.part === 'symptoms' ? scroll : undefined}>
        <View style={row}>
          {body.map((s) => (
            <Chip key={s.id} p={p} label={s.name} selected={picked.includes(s.id)} onPress={() => toggle(s.id)} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }}>
          <TextInput
            value={custom}
            onChangeText={setCustom}
            onSubmitEditing={() => void addOwn()}
            placeholder="Add your own"
            placeholderTextColor={p.ink2}
            maxLength={30}
            returnKeyType="done"
            accessibilityLabel="Add your own symptom"
            style={{ ...type.body, flex: 1, minHeight: 48, borderRadius: radius.input, paddingHorizontal: space.sm, backgroundColor: p.card, color: p.ink }}
          />
          <Chip p={p} label="Add" selected={false} onPress={() => void addOwn()} />
        </View>
      </Section>

      <Section p={p} title="Note" scroll={params.part === 'note' ? scroll : undefined}>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Anything you want to remember"
          placeholderTextColor={p.ink2}
          multiline
          maxLength={500}
          accessibilityLabel="Note"
          style={{ ...type.body, minHeight: 96, borderRadius: radius.input, padding: space.sm, backgroundColor: p.card, color: p.ink, textAlignVertical: 'top' }}
        />
      </Section>
    </Step>
  );
}
