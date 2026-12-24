// Generates src/theme/palette.ts from the colour tokens in ../DESIGN.md. Run: node scripts/gen-palette.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const front = readFileSync(new URL('../../DESIGN.md', import.meta.url), 'utf8').split('---')[1];
const c = {};
for (const m of front.matchAll(/^  ([a-z0-9-]+): "(#[0-9A-Fa-f]{6})"/gm)) c[m[1]] = m[2];

const phases = ['renew', 'glow', 'settle', 'rest', 'still'];
const light = (p) => ({ bg: c[`${p}-bg`], card: c.card, tile: c.tile, ink: c[`${p}-ink`], ink2: c[`${p}-ink2`], cta: c[`${p}-cta`], onCta: c[`${p}-on-cta`], chip: c[`${p}-chip`], line: c[`${p}-line`], bleed: c.bleed, signal: c.signal, danger: c.danger });
const dark = (p) => ({ bg: c[`${p}-bg-dark`], card: c[`${p}-card-dark`], tile: c[`${p}-bg-dark`], ink: c[`${p}-ink-dark`], ink2: c[`${p}-ink2-dark`], cta: c[`${p}-cta-dark`], onCta: c[`${p}-on-cta-dark`], chip: c[`${p}-chip-dark`], line: c[`${p}-line-dark`], bleed: c['bleed-dark'], signal: c['signal-dark'], danger: c['danger-dark'] });

const out = Object.fromEntries(phases.map((p) => [p, { light: light(p), dark: dark(p) }]));
const body = `// Generated from DESIGN.md by scripts/gen-palette.mjs. Do not edit by hand.\n\nexport type Palette = {\n  bg: string; card: string; tile: string; ink: string; ink2: string;\n  cta: string; onCta: string; chip: string; line: string; bleed: string; signal: string; danger: string;\n};\n\nexport const palettes = ${JSON.stringify(out, null, 2)} as const satisfies Record<string, { light: Palette; dark: Palette }>;\n`;
writeFileSync(new URL('../src/theme/palette.ts', import.meta.url), body);
console.log('wrote src/theme/palette.ts');
