import { Card, Choice, Choices, Stepper, T } from '@/components/ui';
import { space, type Palette } from '@/theme';

const PRESETS = [
  { label: '21 active pills, 7 days off', active: 21, brk: 7 },
  { label: '24 active pills, 4 days off', active: 24, brk: 4 },
  { label: '28 active pills, no break', active: 28, brk: 0 },
] as const;

/** Presets for the common pack layouts, and steppers for any other. */
export function PackLayout({ p, active, breakDays, onChange }: { p: Palette; active: number; breakDays: number; onChange: (active: number, breakDays: number) => void }) {
  return (
    <>
      <Choices label="Layout of the pack">
        {PRESETS.map((x) => (
          <Choice key={x.label} p={p} role="radio" label={x.label} selected={active === x.active && breakDays === x.brk} onPress={() => onChange(x.active, x.brk)} />
        ))}
      </Choices>
      <Card p={p} style={{ gap: space.md }}>
        <T p={p} v="bodyStrong">Or set your own</T>
        <Stepper p={p} label="Active pills" value={active} unit="days" min={1} max={84} onChange={(n) => onChange(n, breakDays)} />
        <Stepper p={p} label="Days off" value={breakDays} unit="days" min={0} max={14} onChange={(n) => onChange(active, n)} />
      </Card>
    </>
  );
}
