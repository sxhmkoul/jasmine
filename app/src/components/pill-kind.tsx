import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Choice, Choices, T } from '@/components/ui';
import { findPills, lookOf, pillsFor, type Country, type KnownPill } from '@/domain/pills';
import { radius, space, type, type Palette } from '@/theme';

import { PackLayout } from './pack-layout';
import { PillPicture } from './pill-picture';

/** Which pill it is. `brand` is null for one that is not in the list, which then gets its own layout. */
export type PillKind = { brand: string | null; activeDays: number; breakDays: number };

/** Rows shown before anything is typed, and while typing. */
const FIRST = 3;
const FOUND = 6;
const EVERY_PILL = pillsFor('other').length;

/** A list of pills to type into, and "My pill isn't listed" for any other. Nothing is chosen until the person does. */
export function PillKindPicker({ p, country, value, onChange }: { p: Palette; country: Country | null; value: PillKind | null; onChange: (k: PillKind) => void }) {
  const [typed, setTyped] = useState('');
  const here = country ?? 'other';
  const found = findPills(here, typed);
  const searching = typed.trim() !== '';
  const unlisted = value !== null && value.brand === null;
  // The chosen pill stays in view, whatever is typed.
  const chosen = value?.brand ? findPills(here, value.brand).find((x) => x.name === value.brand) : undefined;
  const rows: KnownPill[] = searching ? found.slice(0, FOUND) : pillsFor(here).slice(0, FIRST);
  if (chosen && !rows.some((x) => x.name === chosen.name)) rows.unshift(chosen);

  return (
    <>
      <View style={{ gap: space.xs }}>
        <TextInput
          value={typed}
          onChangeText={setTyped}
          placeholder="Type the name on your pack"
          placeholderTextColor={p.ink2}
          autoCorrect={false}
          autoCapitalize="words"
          returnKeyType="search"
          accessibilityLabel="Name of your pill"
          style={{ ...type.body, minHeight: 52, borderRadius: radius.input, borderWidth: 1, borderColor: p.line, paddingHorizontal: space.md, backgroundColor: p.card, color: p.ink }}
        />
        <T p={p} v="callout" c="ink2" accessibilityLiveRegion="polite">
          {!searching
            ? `${EVERY_PILL} pills are in the list. What you type stays on this phone.`
            : found.length === 0
              ? 'No pill with that name. Choose “My pill isn’t listed” below.'
              : found.length > FOUND
                ? `${FOUND} of ${found.length} shown. Type more of the name.`
                : 'Check that the layout is the same as on your pack.'}
        </T>
      </View>
      <Choices label="Your pill">
        {rows.map((x) => (
          <Choice
            key={x.name}
            p={p}
            role="radio"
            label={x.name}
            detail={x.detail}
            image={lookOf(x.name) === 'yellow' ? <PillPicture look="yellow" size={44} /> : undefined}
            selected={value?.brand === x.name}
            onPress={() => onChange({ brand: x.name, activeDays: x.activeDays, breakDays: x.breakDays })}
          />
        ))}
        <Choice
          p={p}
          role="radio"
          label="My pill isn’t listed"
          detail="Choose the layout printed on your pack"
          selected={unlisted}
          onPress={() => onChange({ brand: null, activeDays: value?.activeDays ?? 21, breakDays: value?.breakDays ?? 7 })}
        />
      </Choices>
      {unlisted ? <PackLayout p={p} active={value.activeDays} breakDays={value.breakDays} onChange={(activeDays, breakDays) => onChange({ brand: null, activeDays, breakDays })} /> : null}
    </>
  );
}
