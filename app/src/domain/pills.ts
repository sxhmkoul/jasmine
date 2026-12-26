/** Countries that change what the app says about a pill. The answer stays on the phone. */
export const COUNTRIES = [
  { code: 'IN', name: 'India' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
  { code: 'other', name: 'Somewhere else' },
] as const;
export type Country = (typeof COUNTRIES)[number]['code'];

/** How the pack is drawn on Today. */
export type Look = 'yellow' | 'white';

/** Pills with a known layout. Each `detail` is taken from the leaflet for that country. */
const PILLS = [
  {
    name: 'Yasmin',
    activeDays: 21,
    breakDays: 7,
    look: 'yellow' as Look,
    /** Every active pill is identical, so it does not matter which one is taken first. */
    same: true,
    // UK leaflet: 21 light yellow tablets, then 7 days with none. US label: 21 yellow active and 7 white inert tablets.
    detail: (c: Country) => (c === 'US' ? '21 yellow pills, then 7 white ones without hormones' : '21 yellow pills, then 7 days off'),
  },
] as const;

export type KnownPill = { name: string; activeDays: number; breakDays: number; detail: string };

export function pillsFor(country: Country): KnownPill[] {
  return PILLS.map((x) => ({ name: x.name, activeDays: x.activeDays, breakDays: x.breakDays, detail: x.detail(country) }));
}

export function countryName(country: Country | null): string {
  return COUNTRIES.find((c) => c.code === country)?.name ?? 'Not set';
}

export function lookOf(brand: string | null): Look {
  return PILLS.find((x) => x.name === brand)?.look ?? 'white';
}

export function allTheSame(brand: string | null): boolean {
  return PILLS.some((x) => x.name === brand && x.same);
}

export function isCountry(x: unknown): x is Country {
  return COUNTRIES.some((c) => c.code === x);
}

/** A first guess from the phone's own settings, shown so it can be changed. Nothing is looked up. */
export function guessCountry(locale: string | undefined, timeZone: string | undefined): Country {
  if (timeZone === 'Asia/Kolkata' || timeZone === 'Asia/Calcutta') return 'IN';
  if (timeZone === 'Europe/London') return 'GB';
  const region = /[-_]([A-Z]{2})\b/.exec(locale ?? '')?.[1];
  return isCountry(region) ? region : 'other';
}
