import { kindOf, type Country } from './pills.ts';

/** One piece of an answer. `source` is where it is written; the only piece without one is a plain call for help. */
export type Part = { title?: string; text?: string; list?: readonly string[]; source?: string; urgent?: boolean };
export type Answer = {
  id: string;
  group: Group;
  question: string;
  /** Other words a person might search for. */
  words: string;
  parts: readonly Part[];
};
const GROUPS = ['Missed or late pills', 'The 7-day break', 'Strips', 'Side effects and safety'] as const;
export type Group = (typeof GROUPS)[number];

/** The Yasmin leaflet for the UK, revised June 2026. Page numbers are those of the printed leaflet. */
const L = (page: string) => `UK Yasmin leaflet, page ${page}`;
/** "Recommended Actions after Incorrect Use of Combined Hormonal Contraception", FSRH, March 2020, amended July 2021. */
const MISSED = (page: string) => `UK sexual health faculty, missed pill guidance, page ${page}`;
/** "Combined Hormonal Contraception", FSRH, January 2019, amended October 2023. */
const GUIDE = (page: string) => `UK sexual health faculty, combined pill guideline, page ${page}`;

const SOURCES: readonly { cited: string; name: string; link: string }[] = [
  { cited: L(''), name: 'UK Yasmin leaflet, June 2026', link: 'medicines.org.uk/emc/files/pil.1607.pdf' },
  { cited: MISSED(''), name: 'UK sexual health faculty (FSRH), missed pill guidance, July 2021', link: 'cosrh.org' },
  { cited: GUIDE(''), name: 'UK sexual health faculty (FSRH), combined pill guideline, October 2023', link: 'cosrh.org' },
];

/** The documents these answers quote. */
export function sourcesOf(answers: readonly Answer[]): { name: string; link: string }[] {
  return SOURCES.filter((s) => answers.some((a) => a.parts.some((x) => x.source?.startsWith(s.cited))));
}

const UNTIL_SEVEN = 'Use condoms, or don’t have sex, until you have taken 7 pills in a row.';

const EMERGENCY: Part = {
  title: 'Ask about emergency contraception',
  text: 'Ask a pharmacist or doctor as soon as you can if you missed pills in the first week of the strip and had sex without a condom that week or in the break before it. Also ask if you missed more than 7 pills in a row and had sex without a condom.',
  source: MISSED('2'),
};

const STILL: Part = { text: 'After missed pills there is still some chance of pregnancy, even if you follow these steps.', source: MISSED('1') };

const missedMore = (first: Part): Answer => ({
  id: 'missed-more',
  group: 'Missed or late pills',
  question: 'I missed more than one pill',
  words: 'forgot forgotten skipped two three several days emergency',
  parts: [
    first,
    { title: 'Until you have advice', text: `Take the last pill you missed now, and carry on with the strip at your usual time. ${UNTIL_SEVEN}`, source: MISSED('2') },
    { title: 'If they were among the last 7 pills of the strip', text: 'Start the next strip straight after this one, without a break.', source: MISSED('2') },
    EMERGENCY,
    STILL,
  ],
});

const noBreak = (leaflet: readonly Part[], next: Part): Answer => ({
  id: 'no-break',
  group: 'The 7-day break',
  question: 'I didn’t take my 7-day break',
  words: 'missed skipped forgot 7 days off gap week continue straight next strip delay period back to back',
  parts: [
    { title: 'Is it a problem?', text: 'UK guidance for doctors says that taking fewer breaks, or none, is as safe and prevents pregnancy as well as 21 pills and 7 days off. It also says that the monthly bleed has no health benefit.', source: GUIDE('6') },
    ...leaflet,
    next,
  ],
});

const RANDOM_BREAK: Answer = {
  id: 'random-break',
  group: 'The 7-day break',
  question: 'Can I take a break whenever I like?',
  words: 'random randomly stop middle strip pause rest tricycle continuous days off',
  parts: [
    { title: 'First take at least 21 pills in a row', text: 'Every pattern in the UK guidance has at least 21 pills before a break, and no break is longer than 7 days.', source: GUIDE('7') },
    { text: 'If you stop before that, each day without a pill is a missed pill, and you may not be protected.', source: MISSED('2') },
    {
      title: 'Patterns the UK guidance supports',
      list: ['21 pills, then 4 or 7 days off', '3 strips in a row, then 4 or 7 days off', 'No break until you have bled for 3 to 4 days, then 4 days off', 'No break at all'],
      source: GUIDE('7'),
    },
    { text: 'Leaflets describe only the first one, with 7 days off. Ask a doctor or pharmacist before you change your pattern.', source: GUIDE('5') },
  ],
};

const longBreak = (...first: Part[]): Answer => ({
  id: 'long-break',
  group: 'The 7-day break',
  question: 'I started the next strip late',
  words: 'break too long gap forgot restart ran out more than 7 days off 8 9 10 emergency',
  parts: [
    ...first,
    { title: '8 days without a pill', text: 'You are still in time if you start before the hour you took your last pill. For example, after a last pill on Monday at 9 am, that is before 9 am on Wednesday of the next week. The UK guidance then asks for nothing more.', source: MISSED('4') },
    { title: 'Past that hour, or more than 8 days', text: `Take a pill now, and then one every day at your usual time. ${UNTIL_SEVEN}`, source: MISSED('2') },
    { title: 'If you also had sex without a condom during or after the break', text: 'Ask a pharmacist or doctor about emergency contraception as soon as you can, and about a pregnancy test later.', source: MISSED('2') },
    STILL,
  ],
});

const RAN_OUT: Answer = {
  id: 'ran-out',
  group: 'Strips',
  question: 'I ran out of pills',
  words: 'no pills left empty strip order buy new stock pharmacy lost',
  parts: [
    { title: 'You finished the strip', text: 'Then you are in the 7-day break. Start the next strip within 7 days. If that is not possible, see “I started the next strip late”.', source: GUIDE('7') },
    { title: 'You ran out before the end of the strip', text: 'Every day without a pill is a missed pill. Get a new strip as soon as you can and follow the steps for missed pills.', source: MISSED('2') },
    { text: 'Jasmine can tell you a week before you need another strip. Add how many you have in Settings, under Packs left.' },
  ],
};

const CLOT_SIGNS: Part = {
  title: 'Get medical help straight away if you notice',
  urgent: true,
  list: [
    'Swelling, pain or tenderness in one leg, or warmth or a change of colour there',
    'Sudden breathlessness, fast breathing, or a sudden cough with no clear cause',
    'Pain, pressure or heaviness in the chest',
    'Sudden weakness or numbness in the face, an arm or a leg, especially on one side',
    'Sudden confusion, or trouble speaking, seeing or walking',
    'A sudden, severe or long headache with no known cause',
    'Sudden loss of sight or blurred sight, most often in one eye',
    'Severe pain in the stomach',
    'Severe dizziness, fainting, or a fast or uneven heartbeat',
  ],
  source: L('5 and 6'),
};

const clot = (...more: Part[]): Answer => ({
  id: 'clot',
  group: 'Side effects and safety',
  question: 'What are the signs of a blood clot?',
  words: 'thrombosis dvt stroke heart attack leg pain chest breath headache emergency danger risk smoking',
  parts: [
    CLOT_SIGNS,
    ...more,
    { title: 'Tell your doctor if', list: ['you smoke, or are older than about 35', 'you are very overweight', 'you get migraines', 'you have high blood pressure or diabetes', 'someone in your close family had a clot, heart attack or stroke before the age of about 50', 'you need an operation, or will be off your feet for a long time'], source: L('7 and 8') },
  ],
});

/** Answers for Yasmin with 21 pills and 7 days off, from its leaflet first. */
const YASMIN: readonly Answer[] = [
  {
    id: 'late',
    group: 'Missed or late pills',
    question: 'I took a pill late',
    words: 'hours time forgot delay 12 other time',
    parts: [
      { title: 'Less than 12 hours late', text: 'You are protected as usual. Take it as soon as you remember, and the next one at your usual time.', source: L('12') },
      { title: 'More than 12 hours late', text: 'Protection may be lower. Follow the steps for a missed pill.', source: L('12') },
    ],
  },
  {
    id: 'missed-one',
    group: 'Missed or late pills',
    question: 'I missed one pill',
    words: 'forgot forgotten skipped yesterday at once double condom',
    parts: [
      { text: 'Take it as soon as you remember, even if that means two pills at once. Take the next one at your usual time. The rest depends on which pill of the strip it was.', source: L('12') },
      { title: 'Pill 1 to 7', text: 'Also use condoms for the next 7 days. If you had sex in the week before you missed it, you may be pregnant, so contact a doctor.', source: L('12') },
      { title: 'Pill 8 to 14', text: 'You are still protected. You don’t need to do anything else.', source: L('12') },
      { title: 'Pill 15 to 21', text: 'Choose one. Either finish this strip and start the next one without a break. Or stop this strip now, take a break of no more than 7 days, counting the day you missed, and then start the next one. You stay protected both ways.', source: L('13') },
      { title: 'If you don’t bleed in the next break', text: 'You may be pregnant. Contact a doctor before you start another strip.', source: L('13') },
    ],
  },
  missedMore({ text: 'Contact a doctor. The more pills you miss, the higher the chance of pregnancy.', source: L('12') }),
  {
    id: 'sick',
    group: 'Missed or late pills',
    question: 'I vomited or had diarrhoea',
    words: 'sick threw up stomach diarrhea ill vomit',
    parts: [
      { text: 'If you vomit within 3 to 4 hours of taking a pill, or have severe diarrhoea, your body may not have taken it in. It is almost the same as missing it.', source: L('14') },
      { title: 'What to do', text: 'Take another pill from a spare strip as soon as you can, within 12 hours of your usual time. If it is later than that, follow the steps for a missed pill.', source: L('14') },
    ],
  },
  {
    id: 'too-many',
    group: 'Missed or late pills',
    question: 'I took too many pills',
    words: 'took two 2 double extra overdose child',
    parts: [{ text: 'There are no reports of serious harm. You may feel sick, vomit or bleed. Ask a doctor or pharmacist what to do, and also if a child has taken any.', source: L('12') }],
  },
  noBreak(
    [
      { text: 'The leaflet does not recommend it, but describes it as a way to delay a period.', source: L('14') },
      { title: 'What to expect', text: 'You may have light bleeding, or bleeding like a period, while you take the second strip.', source: L('14') },
    ],
    { title: 'What to do now', text: 'Finish the strip you are on, take the usual 7-day break, and then start the next one.', source: L('14') },
  ),
  {
    id: 'short-break',
    group: 'The 7-day break',
    question: 'Can the break be shorter?',
    words: 'gap week less 7 days off change day period start earlier',
    parts: [{ text: 'Yes, but never longer. With 3 days or less you may not bleed in those days, and may have light bleeding, or bleeding like a period, later.', source: L('14') }],
  },
  RANDOM_BREAK,
  longBreak({ text: 'The leaflet allows 7 days without a pill at most. Count the full days on which you took none.', source: L('14') }),
  {
    id: 'protected',
    group: 'The 7-day break',
    question: 'Am I protected during the break?',
    words: 'safe pregnant sex condom gap week 7 days off',
    parts: [{ text: 'Yes, if you took the strip as described and start the next one on day 8, whether or not the bleeding has stopped.', source: L('11') }],
  },
  {
    id: 'no-bleed',
    group: 'The 7-day break',
    question: 'I didn’t bleed in the break',
    words: 'no period missed period pregnant pregnancy withdrawal bleeding 7 days off late',
    parts: [
      { title: 'You took every pill correctly', text: 'With no vomiting or severe diarrhoea, and no other medicines, it is very unlikely that you are pregnant.', source: L('9') },
      { title: 'You missed a pill in that strip', text: 'You may be pregnant. Contact a doctor before you start the next strip.', source: L('13') },
      { title: 'It is the second time in a row', text: 'You may be pregnant. Contact a doctor straight away, and don’t start the next strip until you are sure that you are not.', source: L('9') },
    ],
  },
  {
    id: 'any-pill',
    group: 'Strips',
    question: 'Does it matter which pill I start with?',
    words: 'new strip pack middle random day weekday first pocket order same',
    parts: [
      { text: 'Every pill in the strip is the same: 3 mg drospirenone and 0.03 mg ethinylestradiol.', source: L('16') },
      { text: 'The leaflet starts at the pill with today’s weekday printed next to it and follows the arrows. Then the strip shows whether you took today’s pill.', source: L('11') },
    ],
  },
  RAN_OUT,
  clot(
    { title: 'How likely it is', text: 'About 9 to 12 in 10,000 women taking Yasmin get one in a year. Without the pill, and not pregnant, it is about 2 in 10,000. The risk is highest in the first year, and when you start again after 4 weeks or more without it.', source: L('6 and 7') },
  ),
  {
    id: 'side-effects',
    group: 'Side effects and safety',
    question: 'What are the side effects?',
    words: 'headache nausea acne breast pain weight hair loss migraine mood discharge rash sick sex drive libido',
    parts: [
      { title: 'Contact a doctor straight away if', urgent: true, text: 'Your face, tongue or throat swells, or you have trouble swallowing, or you get hives, possibly with trouble breathing.', source: L('14') },
      { title: 'Common: 1 to 10 in 100 people', list: ['Changes in periods, or bleeding between them', 'Breast pain or tenderness', 'Headache or migraine', 'Low mood', 'Feeling sick', 'Thick white discharge, or a yeast infection'], source: L('15') },
      { title: 'Uncommon: 1 to 10 in 1,000', list: ['Larger breasts', 'Changes in interest in sex', 'High or low blood pressure', 'Vomiting or diarrhoea', 'Acne, severe itching, rash or hair loss', 'An infection of the vagina', 'Swelling from fluid, or a change in weight'], source: L('15') },
      { title: 'Rare: 1 to 10 in 10,000', list: ['Allergic reactions or asthma', 'Fluid from the breasts', 'Hearing problems', 'Two skin conditions: painful red lumps, or a rash with target-shaped spots', 'A blood clot'], source: L('15') },
      { text: 'Talk to a doctor about any side effect that is severe or doesn’t go away.', source: L('14') },
    ],
  },
  {
    id: 'bleeding',
    group: 'Side effects and safety',
    question: 'I’m bleeding on days with a pill',
    words: 'spotting between periods breakthrough unexpected middle strip blood',
    parts: [{ text: 'This can happen in the first few months. See a doctor if it goes on for more than a few months, or if it begins after some months.', source: L('9') }],
  },
  {
    id: 'mood',
    group: 'Side effects and safety',
    question: 'My mood has changed',
    words: 'depressed depression sad anxious low irritable mental',
    parts: [
      { text: 'Some women taking the pill have reported low mood or depression. Contact a doctor as soon as you can. Depression can be serious and can lead to suicidal thoughts.', source: L('9') },
      { text: 'If you think you might hurt yourself, get emergency help now.', urgent: true },
    ],
  },
  {
    id: 'medicines',
    group: 'Side effects and safety',
    question: 'Do other medicines affect it?',
    words: 'stop working antibiotic epilepsy tuberculosis tb hiv hepatitis st john’s wort herbal interaction drug tablets',
    parts: [
      { title: 'Don’t take Yasmin with some hepatitis C medicines', urgent: true, text: 'They are ombitasvir with paritaprevir and ritonavir, dasabuvir, glecaprevir with pibrentasvir, and sofosbuvir with velpatasvir and voxilaprevir. Together they may affect the liver.', source: L('3 and 10') },
      { title: 'Medicines that can make it work less well', list: ['Some medicines for epilepsy, tuberculosis, HIV and hepatitis C', 'Griseofulvin and ketoconazole, for fungal infections', 'Etoricoxib, for arthritis', 'Bosentan, for high blood pressure in the lungs', 'St John’s wort, a herbal remedy'], source: L('9 and 10') },
      { title: 'If you take lamotrigine for epilepsy', text: 'Yasmin can change how it works, and seizures may come more often. Talk to your doctor first.', source: L('10') },
      { text: 'Tell your doctor or pharmacist about everything you take. They can say whether you need condoms too, and for how long.', source: L('9') },
    ],
  },
  {
    id: 'stop',
    group: 'Side effects and safety',
    question: 'Can I stop taking it?',
    words: 'quit come off pregnant baby conceive end anymore any more keep',
    parts: [
      { text: 'Yes, whenever you want. If you don’t want to become pregnant, ask a doctor about other methods first.', source: L('14') },
      { text: 'If you want to become pregnant, the leaflet suggests waiting for a period first, because the due date is then easier to work out.', source: L('14') },
    ],
  },
];

/** Answers for the other pills that have 21 the same and then 7 days off. Their own leaflets were not read, so nothing here is about one brand. */
const STANDARD: readonly Answer[] = [
  {
    id: 'missed-one',
    group: 'Missed or late pills',
    question: 'I missed one pill',
    words: 'forgot forgotten skipped yesterday late hours at once condom',
    parts: [
      { text: 'Take it as soon as you can, and take the rest at your usual time.', source: MISSED('2') },
      { text: 'The UK guidance asks for nothing more if you took the pills before it correctly. Some leaflets are stricter and ask for condoms for 7 days, so check yours.', source: MISSED('2') },
    ],
  },
  missedMore({ text: 'This means 72 hours or more since your last pill. Check your leaflet, or ask a doctor or pharmacist.', source: MISSED('2') }),
  noBreak([], { title: 'What to expect', text: 'Bleeding at times you don’t expect is common.', source: GUIDE('5') }),
  RANDOM_BREAK,
  longBreak(),
  RAN_OUT,
  clot(),
];

/** The answers that fit a pill, and what to say about the ones that are missing. Nothing is shown that was written for another kind of pill. */
export function helpFor(brand: string | null, country: Country | null): { answers: readonly Answer[]; note: string } {
  const kind = kindOf(brand, country);
  if (brand === 'Yasmin' && kind === 'standard') {
    return { answers: YASMIN, note: `The answers come from the UK leaflet and UK guidance for doctors.${country === 'GB' ? '' : ' If the leaflet in your pack says something else, follow yours.'} They don’t replace a doctor or pharmacist.` };
  }
  if (brand === 'Yasmin') {
    return { answers: YASMIN.filter((x) => x.group === 'Side effects and safety'), note: 'The answers come from the UK leaflet. US packs also have white pills, and their steps for missed pills are different, so follow the leaflet in your pack for those.' };
  }
  if (kind === 'standard') {
    return { answers: STANDARD, note: `Jasmine has not read the ${brand} leaflet. The answers come from UK guidance for this type of pill. If your leaflet says something else, follow your leaflet.` };
  }
  if (kind === 'combined') return { answers: [clot()], note: `Jasmine has not read the ${brand} leaflet. For missed pills, follow the leaflet in your pack or ask a pharmacist.` };
  return { answers: [], note: `Jasmine has no answers for ${brand ?? 'this pill'} yet. Follow the leaflet in your pack, or ask a pharmacist.` };
}

/** Whether a link to this answer leads anywhere for this pill. Without an `id`, whether there are any answers. */
export function hasHelp(brand: string | null, country: Country | null, id?: string): boolean {
  const { answers } = helpFor(brand, country);
  return id === undefined ? answers.length > 0 : answers.some((a) => a.id === id);
}

/** Answers by group, in a fixed order, without empty groups. */
export function grouped(answers: readonly Answer[]): { group: Group; answers: Answer[] }[] {
  return GROUPS.map((group) => ({ group, answers: answers.filter((a) => a.group === group) })).filter((g) => g.answers.length > 0);
}

/** Words that say nothing about which answer is wanted. "Pill" and "take" are in nearly all of them. */
const EMPTY = new Set('pill pills take taking took happen happens a am an and are at be been can could did do does for from get got had has have how i if in is it its just me my of on or should so that the then there this to was what when which will with would you your'.split(' '));
const split = (s: string) => s.toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(Boolean);

/** The answers that fit what was typed, best first: words in the question count most, then the search words, then the text. */
export function search(answers: readonly Answer[], typed: string): Answer[] {
  const asked = split(typed).filter((w) => !EMPTY.has(w));
  if (!asked.length) return [];
  const scored = answers.map((a, i) => {
    const places: [string[], number][] = [[split(a.question), 5], [split(a.words), 3], [split(a.parts.map((x) => [x.title, x.text, ...(x.list ?? [])].join(' ')).join(' ')), 1]];
    let score = 0;
    let found = 0;
    for (const w of asked) {
      // "bleed" finds "bleeding", and "missing" finds "missed".
      const stem = w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w;
      const best = Math.max(0, ...places.map(([words, worth]) => (words.includes(w) ? worth + 1 : stem.length > 2 && words.some((x) => x.startsWith(stem)) ? worth : 0)));
      if (best) found++;
      score += best;
    }
    return { a, i, score, found };
  });
  const most = Math.max(...scored.map((x) => x.found));
  if (most === 0) return [];
  return scored.filter((x) => x.found === most).sort((x, y) => y.score - x.score || x.i - y.i).map((x) => x.a);
}
