/** A pill taken from a pack: its day, and the pocket it came from if the person pointed at one. */
export type Popped = { date: string; slot: number | null };

/**
 * Which day each pocket of the blister was emptied, or null while it still holds a pill. Index 0 is pocket 1.
 * Someone can start anywhere, so a pill with no pocket of its own comes from the next full one after the pill before it,
 * the way the arrows on a blister run, and wraps round at the end.
 */
export function pockets(count: number, taken: readonly Popped[]): (string | null)[] {
  const out: (string | null)[] = Array(count).fill(null);
  const byDate = [...taken].sort((a, b) => (a.date < b.date ? -1 : 1));
  const own = new Set<Popped>();
  for (const t of byDate) {
    if (t.slot !== null && t.slot >= 1 && t.slot <= count && out[t.slot - 1] === null) {
      out[t.slot - 1] = t.date;
      own.add(t);
    }
  }
  let last = -1;
  for (const t of byDate) {
    if (own.has(t)) {
      last = t.slot! - 1;
      continue;
    }
    for (let step = 1; step <= count; step++) {
      const i = (last + step) % count;
      if (out[i] !== null) continue;
      out[i] = t.date;
      last = i;
      break;
    }
  }
  return out;
}
