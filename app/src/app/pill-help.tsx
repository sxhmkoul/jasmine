import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';

import { Step } from '@/components/step';
import { Card, PrimaryButton, Press, T } from '@/components/ui';
import { getActivePill, type ActivePill } from '@/data/pill';
import { useDb, useProfile } from '@/db/provider';
import { grouped, helpFor, search, sourcesOf, type Answer, type Part } from '@/domain/help';
import { radius, space, type, usePalette, type Palette } from '@/theme';

function PartText({ p, part, last }: { p: Palette; part: Part; /** The next part has another source, so this one is named here. */ last: boolean }) {
  const ink = part.urgent ? 'danger' : 'ink';
  return (
    <View style={{ gap: space.xxs }}>
      {part.title ? <T p={p} v="label" c={ink}>{part.title}</T> : null}
      {part.text ? <T p={p} v="callout">{part.text}</T> : null}
      {part.list?.map((x) => (
        <View key={x} accessible style={{ flexDirection: 'row', gap: space.xs }}>
          <View style={{ width: 6, height: 6, marginTop: 8, borderRadius: 3, backgroundColor: p[ink] }} />
          <T p={p} v="callout" style={{ flex: 1 }}>{x}</T>
        </View>
      ))}
      {last && part.source ? <T p={p} v="caption" c="ink2">{part.source}</T> : null}
    </View>
  );
}

function AnswerRow({ p, answer, open, first, onToggle }: { p: Palette; answer: Answer; open: boolean; first: boolean; onToggle: () => void }) {
  return (
    <View style={{ borderTopWidth: first ? 0 : 1, borderColor: p.chip }}>
      <Press onPress={onToggle} accessibilityState={{ expanded: open }} style={{ minHeight: 52, paddingVertical: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <T p={p} v="bodyStrong" style={{ flex: 1 }}>{answer.question}</T>
        <SymbolView name={open ? { ios: 'chevron.up', android: 'keyboard_arrow_up', web: 'keyboard_arrow_up' } : { ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' }} size={22} tintColor={p.ink2} />
      </Press>
      {open ? (
        <View style={{ gap: space.sm, paddingBottom: space.md }}>
          {answer.parts.map((part, i) => <PartText key={i} p={p} part={part} last={answer.parts[i + 1]?.source !== part.source} />)}
        </View>
      ) : null}
    </View>
  );
}

/** Questions about the pill, each answered from a leaflet or published guidance that is named under it. `open` starts at one answer. */
export default function PillHelp() {
  const db = useDb();
  const router = useRouter();
  const { profile } = useProfile();
  const p = usePalette('still');
  const params = useLocalSearchParams<{ open?: string }>();
  const [pill, setPill] = useState<ActivePill | null>(null);
  const [typed, setTyped] = useState('');
  const [open, setOpen] = useState<string | null>(params.open ?? null);

  useEffect(() => { void getActivePill(db).then(setPill); }, [db]);

  if (!pill) return null;
  const { answers, note } = helpFor(pill.brand, profile?.country ?? null);
  const searching = typed.trim() !== '';
  const found = search(answers, typed);
  const asked = searching ? undefined : answers.find((a) => a.id === params.open);
  const sections = searching
    ? found.length ? [{ title: found.length === 1 ? '1 answer' : `${found.length} answers`, answers: found }] : []
    : [...(asked ? [{ title: null, answers: [asked] }] : []), ...grouped(answers.filter((a) => a !== asked)).map((g) => ({ title: g.group, answers: g.answers }))];

  return (
    <Step title={pill.brand ? `Questions about ${pill.brand}` : 'Questions about your pill'} lead={note} footer={() => <PrimaryButton p={p} label="Close" onPress={() => router.back()} />}>
      {answers.length > 1 ? (
        <TextInput
          value={typed}
          onChangeText={setTyped}
          placeholder={`Search, for example “${answers.some((a) => a.id === 'no-break') ? 'missed break' : 'headache'}”`}
          placeholderTextColor={p.ink2}
          returnKeyType="search"
          accessibilityLabel="Search the questions"
          style={{ ...type.body, minHeight: 52, borderRadius: radius.input, borderWidth: 1, borderColor: p.line, paddingHorizontal: space.md, backgroundColor: p.card, color: p.ink }}
        />
      ) : null}
      {searching && !found.length ? <T p={p} v="body" accessibilityLiveRegion="polite">Nothing here answers that. Try one word, like “late” or “bleeding”, or ask a pharmacist.</T> : null}
      {sections.map((s) => (
        <View key={s.title ?? 'asked'} style={{ gap: space.xs }}>
          {s.title ? <T p={p} v="headline" accessibilityRole="header">{s.title}</T> : null}
          <Card p={p} style={{ paddingVertical: space.xxs }}>
            {s.answers.map((a, i) => <AnswerRow key={a.id} p={p} answer={a} first={i === 0} open={open === a.id} onToggle={() => setOpen(open === a.id ? null : a.id)} />)}
          </Card>
        </View>
      ))}
      {answers.length ? (
        <View style={{ gap: space.xs }}>
          <T p={p} v="label" accessibilityRole="header">Sources</T>
          {sourcesOf(answers).map((x) => (
            <View key={x.name}>
              <T p={p} v="callout">{x.name}</T>
              <T p={p} v="caption" c="ink2" selectable>{x.link}</T>
            </View>
          ))}
        </View>
      ) : null}
    </Step>
  );
}
