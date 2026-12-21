import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';

import { Step } from '@/components/step';
import { Chip, GhostButton, PrimaryButton, T } from '@/components/ui';
import { addCustomSymptom, getDayLog, getSymptoms, saveDayLog, type Symptom } from '@/data/logs';
import { getActivePill, getDoses, markDose, undoDose, type ActivePill } from '@/data/pill';
import { useDb } from '@/db/provider';
import type { Flow } from '@/domain/cycle';
import { parseYmd, toYmd } from '@/domain/dates';
import { pillDay } from '@/domain/pill';
import { radius, space, type, usePalette, type Palette } from '@/theme';

const FLOWS: { key: Flow; label: string; size: number; symbol: SymbolViewProps['name'] }[] = [
  { key: 'none', label: 'None', size: 14, symbol: { ios: 'minus', android: 'remove', web: 'remove' } },
  { key: 'spotting', label: 'Spotting', size: 12, symbol: { ios: 'drop', android: 'water_drop', web: 'water_drop' } },
  { key: 'light', label: 'Light', size: 14, symbol: { ios: 'drop.fill', android: 'water_drop', web: 'water_drop' } },
  { key: 'medium', label: 'Medium', size: 18, symbol: { ios: 'drop.fill', android: 'water_drop', web: 'water_drop' } },
  { key: 'heavy', label: 'Heavy', size: 22, symbol: { ios: 'drop.fill', android: 'water_drop', web: 'water_drop' } },
];

const row = { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs } as const;

function Section({ p, title, children }: { p: Palette; title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space.xs, marginTop: space.xs }}>
      <T p={p} v="headline" accessibilityRole="header">{title}</T>
      {children}
    </View>
  );
}

/** The day sheet: flow, how she feels, symptoms and a note for one day. Today only, for now. */
export default function DaySheet() {
  const db = useDb();
  const router = useRouter();
  const p = usePalette('still');
  const params = useLocalSearchParams<{ date?: string }>();
  const today = toYmd(new Date());
  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) && params.date <= today ? params.date : today;

  const [options, setOptions] = useState<Symptom[]>([]);
  const [flow, setFlow] = useState<Flow | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [note, setNote] = useState('');
  const [custom, setCustom] = useState('');
  const [pill, setPill] = useState<ActivePill | null>(null);
  const [dose, setDose] = useState<'taken' | 'skipped' | null>(null);
  const [doseBefore, setDoseBefore] = useState<'taken' | 'skipped' | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void (async () => {
      const [list, log, active, doses] = await Promise.all([getSymptoms(db), getDayLog(db, date), getActivePill(db), getDoses(db, date, date)]);
      setPill(active);
      setDose(doses[0]?.status ?? null);
      setDoseBefore(doses[0]?.status ?? null);
      setOptions(list);
      setFlow(log.flow);
      setPicked(log.symptomIds);
      setNote(log.note);
      setLoaded(true);
    })();
  }, [db, date]);

  const toggle = (id: number) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  async function addOwn() {
    const id = await addCustomSymptom(db, custom);
    if (id === null) return;
    setOptions(await getSymptoms(db));
    setPicked((cur) => (cur.includes(id) ? cur : [...cur, id]));
    setCustom('');
  }

  async function save() {
    await saveDayLog(db, date, { flow, note, symptomIds: picked });
    if (pill && dose !== doseBefore) {
      await undoDose(db, date);
      if (dose) await markDose(db, pill, date, dose, dose === 'taken' && date === today ? new Date() : null);
    }
    router.back();
  }

  if (!loaded) return null;
  const heading = date === today ? 'Today' : parseYmd(date).toLocaleDateString([], { weekday: 'long' });
  const moods = options.filter((o) => o.category === 'mood');
  const body = options.filter((o) => o.category !== 'mood');
  const pillIsDue = pill !== null && pillDay(pill.schedule, date).kind === 'active';

  return (
    <Step
      title={heading}
      lead={parseYmd(date).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
      footer={() => (
        <>
          <PrimaryButton p={p} label="Save entry" onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      {pillIsDue ? (
        <Section p={p} title="Pill">
          <View style={row} accessibilityRole="radiogroup">
            <Chip p={p} role="radio" label="Taken" selected={dose === 'taken'} onPress={() => setDose(dose === 'taken' ? null : 'taken')} />
            <Chip p={p} role="radio" label="Skipped" selected={dose === 'skipped'} onPress={() => setDose(dose === 'skipped' ? null : 'skipped')} />
          </View>
        </Section>
      ) : null}

      <Section p={p} title="Flow">
        <View style={row} accessibilityRole="radiogroup">
          {FLOWS.map((f) => (
            <Chip
              key={f.key}
              p={p}
              role="radio"
              label={f.label}
              selected={flow === f.key}
              onPress={() => setFlow(flow === f.key ? null : f.key)}
              icon={<SymbolView name={f.symbol} size={f.size} tintColor={p.ink} />}
            />
          ))}
        </View>
      </Section>

      <Section p={p} title="How I feel">
        <View style={row}>
          {moods.map((m) => (
            <Chip key={m.id} p={p} label={m.name} selected={picked.includes(m.id)} onPress={() => toggle(m.id)} />
          ))}
        </View>
      </Section>

      <Section p={p} title="Symptoms">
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

      <Section p={p} title="Note">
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
