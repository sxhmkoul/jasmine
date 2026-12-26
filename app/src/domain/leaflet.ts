import type { PackDay } from './pill.ts';
import type { Country } from './pills.ts';

/** A sentence from a leaflet in plain words, and where it is written. */
export type Fact = { text: string; source: string };

/** The Yasmin leaflet for the UK, revised June 2026. Page numbers are those of the printed leaflet. */
const yasmin = (page: number, text: string): Fact => ({ text, source: `UK Yasmin leaflet, page ${page}` });

/**
 * What the leaflet says about this day of the pack. Only for a pill whose leaflet the app has read; every other pill
 * gets nothing rather than a guess. Written so it is true for a day in the past too.
 */
export function dayFact(brand: string | null, country: Country | null, day: PackDay): Fact | null {
  if (brand !== 'Yasmin') return null;
  // The US pack has seven white pills in place of the break, so what the UK leaflet says about the break does not fit it.
  const us = country === 'US';
  const n = day.dayInPhase;
  if (day.kind === 'active') {
    if (n === 21) return us ? null : yasmin(11, 'The last pill of the strip. No pills for the 7 days after it, then the next strip starts.');
    if (n >= 8 && n <= 14) return yasmin(12, 'A pill taken less than 12 hours late protects as usual.');
    return yasmin(12, 'Forgetting a pill matters most at the beginning and at the end of a strip.');
  }
  if (us) return null;
  if (n === 1) return yasmin(11, 'No pills for 7 days. If the strip was taken as described, you are protected during the break too.');
  if (n <= 3) return yasmin(11, 'Bleeding usually starts on the 2nd or 3rd day of the break.');
  if (n < 7) return yasmin(14, 'The break can be shorter than 7 days, but never longer.');
  return yasmin(11, 'The next strip starts the day after this one, whether or not the bleeding has stopped.');
}

/** Said on a pill day with bleeding logged. */
export function bleedFact(brand: string | null, day: PackDay): Fact | null {
  if (brand !== 'Yasmin' || day.kind !== 'active') return null;
  return yasmin(9, 'Unexpected bleeding can happen during the first few months. If it goes on for more than a few months, or begins after some months, see a doctor.');
}
