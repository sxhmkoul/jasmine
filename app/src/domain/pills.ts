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

/** What a strip holds. `off` are days with nothing to take, or with pills that have no hormones. */
const LAYOUTS = {
  '21': { activeDays: 21, breakDays: 7, detail: '21 pills, then 7 days off' },
  '21+7': { activeDays: 21, breakDays: 7, detail: '21 pills, then 7 without hormones' },
  '21+7 iron': { activeDays: 21, breakDays: 7, detail: '21 pills, then 7 iron pills' },
  '24+4': { activeDays: 24, breakDays: 4, detail: '24 pills, then 4 without hormones' },
  '26+2 iron': { activeDays: 26, breakDays: 2, detail: '26 pills, then 2 iron pills' },
  '28': { activeDays: 28, breakDays: 0, detail: '28 pills, with no break' },
} as const;
type Layout = keyof typeof LAYOUTS;

/** `mini`: a pill with one hormone. The rest have two. */
type Entry = { name: string; countries: readonly Country[]; layout: Layout; mini?: boolean; /** The pills with hormones differ, so they have an order. */ ordered?: boolean };

const row = (countries: readonly Country[], layout: Layout, names: readonly string[], more: Pick<Entry, 'mini' | 'ordered'> = {}): Entry[] => names.map((name) => ({ name, countries, layout, ...more }));

/**
 * The pills Jasmine knows by name. A pill is only here when a published source gives its layout; any other is set up by
 * the layout printed on its pack. The first few of a country are shown before anything is typed.
 */
const PILLS: readonly Entry[] = [
  // UK Yasmin leaflet, June 2026: 21 tablets, then 7 days with none. US label: 21 yellow, then 7 white without hormones.
  ...row(['IN', 'GB', 'other'], '21', ['Yasmin']),
  ...row(['US'], '21+7', ['Yasmin']),

  // India. Mala-N: Reference Manual for Oral Contraceptive Pills, Ministry of Health and Family Welfare, 2016, page 26.
  // The other four: strip size and contents from Indian pharmacy listings, December 2026. Mala-D has the same contents as Mala-N.
  ...row(['IN'], '21+7 iron', ['Mala-N', 'Mala-D']),
  ...row(['IN'], '21', ['Femilon', 'Novelon', 'Loette']),

  // UK. The North East London NHS formulary, February 2025, lists these as 21-day pills.
  ...row(['GB'], '21', ['Microgynon 30', 'Rigevidon', 'Marvelon']),
  // UK Microgynon 30 ED leaflet.
  ...row(['GB'], '21+7', ['Microgynon 30 ED']),
  ...row(['GB'], '21', ['Akizza', 'Ambelina', 'Bimizza', 'Brevinor', 'Cilique', 'Cimizt', 'Dretine', 'Elevin', 'Ellanite', 'Femodene', 'Femodette', 'Gedarel', 'Katya', 'Levest', 'Lizinna', 'Lucette', 'Maexeni', 'Mercilon', 'Millinette', 'Norimin', 'Ovranette', 'Sunya', 'Yacella']),
  ...row(['GB'], '21', ['Logynon', 'Synphase', 'TriRegol'], { ordered: true }),
  // The UK sexual health faculty's guidance of March 2020 calls these two 24/4.
  ...row(['GB'], '24+4', ['Eloine', 'Zoely']),
  // The same formulary for the names, and the NHS page on the progestogen-only pill for "28 pills in a pack", with no break.
  ...row(['GB'], '28', ['Cerazette', 'Cerelle', 'Desorex', 'Noriday', 'Zelleta'], { mini: true }),

  // US. Each from its own label at api.fda.gov, December 2026.
  ...row(['US'], '21+7', ['Sprintec']),
  ...row(['US'], '21+7 iron', ['Junel Fe 1/20']),
  ...row(['US'], '24+4', ['Yaz']),
  ...row(['US'], '21+7', ['Apri', 'Aviane', 'Cryselle', 'Estarylla', 'Kurvelo', 'Levora', 'Lutera', 'Mili', 'Portia', 'Safyral', 'Syeda', 'Tydemy', 'Vienva']),
  ...row(['US'], '21+7', ['Tri-Estarylla', 'Tri-Sprintec'], { ordered: true }),
  ...row(['US'], '21+7 iron', ['Blisovi Fe 1/20', 'Larin Fe 1/20', 'Microgestin Fe 1/20']),
  ...row(['US'], '24+4', ['Beyaz', 'Jasmiel', 'Lo-Zumandimine', 'Loryna', 'Nikki', 'Vestura']),
  ...row(['US'], '24+4', ['Slynd'], { mini: true }),
  ...row(['US'], '26+2 iron', ['Lo Loestrin Fe'], { ordered: true }),
  ...row(['US'], '28', ['Opill'], { mini: true }),
];

export type KnownPill = { name: string; activeDays: number; breakDays: number; detail: string };

const known = ({ name, layout }: Entry): KnownPill => ({ name, ...LAYOUTS[layout] });

/** Every pill once. One sold in this country comes first, with the layout it has there. */
function inOrder(country: Country): Entry[] {
  const here = PILLS.filter((x) => x.countries.includes(country));
  const names = new Set(here.map((x) => x.name));
  const rest = PILLS.filter((x, i) => !names.has(x.name) && PILLS.findIndex((y) => y.name === x.name) === i);
  return [...here, ...rest];
}

/** The pills of a country, the best known first. Somewhere else gets every pill. */
export function pillsFor(country: Country): KnownPill[] {
  return inOrder(country).filter((x) => country === 'other' || x.countries.includes(country)).map(known);
}

/** Small letters and digits only, so "mala n" finds Mala-N. */
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Pills whose name has what was typed: names that begin with it first, and this country before others. */
export function findPills(country: Country, typed: string): KnownPill[] {
  const q = plain(typed);
  if (!q) return [];
  const all = inOrder(country);
  const begins = all.filter((x) => plain(x.name).startsWith(q));
  return [...begins, ...all.filter((x) => !begins.includes(x) && plain(x.name).includes(q))].map(known);
}

const entry = (brand: string | null, country: Country | null): Entry | undefined => inOrder(country ?? 'other').find((x) => x.name === brand);

/**
 * What general advice fits a pill. `standard`: two hormones, 21 pills that are all the same, and days with nothing to take,
 * which is what the UK faculty's guidance on missed pills is written for. `combined`: any other pill with two hormones.
 */
export function kindOf(brand: string | null, country: Country | null): 'standard' | 'combined' | 'mini' | null {
  const x = entry(brand, country);
  if (!x) return null;
  if (x.mini) return 'mini';
  return x.layout === '21' && !x.ordered ? 'standard' : 'combined';
}

export function countryName(country: Country | null): string {
  return COUNTRIES.find((c) => c.code === country)?.name ?? 'Not set';
}

/** Only a pill whose leaflet describes it is drawn in its own colour. */
export function lookOf(brand: string | null): Look {
  return brand === 'Yasmin' ? 'yellow' : 'white';
}

/** Every pill with hormones is identical, so it does not matter which one is taken first. */
export function allTheSame(brand: string | null): boolean {
  return PILLS.some((x) => x.name === brand && !x.ordered);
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
