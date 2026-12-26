import { Choice } from '@/components/ui';
import { lookOf, pillsFor, type Country } from '@/domain/pills';
import type { Palette } from '@/theme';

import { PackLayout } from './pack-layout';
import { PillPicture } from './pill-picture';

/** Which pill it is. `brand` is null for one that is not in the list, which then gets its own layout. */
export type PillKind = { brand: string | null; activeDays: number; breakDays: number };

/** The pills Jasmine knows, and "My pill isn't listed" for any other. Nothing is chosen until the person does. */
export function PillKindPicker({ p, country, value, onChange }: { p: Palette; country: Country | null; value: PillKind | null; onChange: (k: PillKind) => void }) {
  const unlisted = value !== null && value.brand === null;
  return (
    <>
      {pillsFor(country ?? 'other').map((x) => (
        <Choice
          key={x.name}
          p={p}
          label={x.name}
          detail={x.detail}
          image={<PillPicture look={lookOf(x.name)} size={44} />}
          selected={value?.brand === x.name}
          onPress={() => onChange({ brand: x.name, activeDays: x.activeDays, breakDays: x.breakDays })}
        />
      ))}
      <Choice
        p={p}
        label="My pill isn’t listed"
        detail="Choose the layout printed on your pack"
        selected={unlisted}
        onPress={() => onChange({ brand: null, activeDays: value?.activeDays ?? 21, breakDays: value?.breakDays ?? 7 })}
      />
      {unlisted ? <PackLayout p={p} active={value.activeDays} breakDays={value.breakDays} onChange={(activeDays, breakDays) => onChange({ brand: null, activeDays, breakDays })} /> : null}
    </>
  );
}
