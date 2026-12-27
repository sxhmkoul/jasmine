import { Choice, Choices } from '@/components/ui';
import { COUNTRIES, type Country } from '@/domain/pills';
import type { Palette } from '@/theme';

export function CountryChoice({ p, value, onChange }: { p: Palette; value: Country | null; onChange: (c: Country) => void }) {
  return (
    <Choices label="Country">
      {COUNTRIES.map((c) => <Choice key={c.code} p={p} role="radio" label={c.name} selected={value === c.code} onPress={() => onChange(c.code)} />)}
    </Choices>
  );
}
