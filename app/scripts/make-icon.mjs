// Writes the app icon, splash and notification images: a ring of beads, one of them larger, like the ring on Today.
// Run with `node scripts/make-icon.mjs`. New images need a new native build to appear.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

import { palettes } from '../src/theme/palette.ts';

const PHASES = ['renew', 'glow', 'settle', 'rest'];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Bead centres and radii as fractions of the ring radius. */
function beads(count, today) {
  const step = (2 * Math.PI) / count;
  return Array.from({ length: count }, (_, i) => {
    const a = (i + 0.5) * step - Math.PI / 2;
    return { x: Math.cos(a), y: Math.sin(a), r: step * (i === today ? 0.56 : 0.36), phase: PHASES[Math.floor((i / count) * 4)] };
  });
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  let crc = 0xffffffff;
  for (const b of body) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}

/** `ring` is the ring radius as a fraction of the image. Without `bg` the image is transparent. */
function draw(name, { size, ring, color, bg, count = 12, today = 4 }) {
  const channels = bg ? 3 : 4; // the App Store refuses an icon with an alpha channel
  const px = Buffer.alloc(size * size * channels);
  if (bg) for (let i = 0; i < px.length; i++) px[i] = rgb(bg)[i % 3];
  const R = ring * size;
  for (const b of beads(count, today)) {
    const [cx, cy, r, c] = [size / 2 + b.x * R, size / 2 + b.y * R, b.r * R, rgb(color(b.phase))];
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) {
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        const cover = Math.max(0, Math.min(1, r + 0.5 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy)));
        if (!cover) continue;
        const at = (y * size + x) * channels;
        for (let k = 0; k < 3; k++) px[at + k] = bg ? Math.round(px[at + k] * (1 - cover) + c[k] * cover) : c[k];
        if (!bg) px[at + 3] = Math.round(cover * 255);
      }
    }
  }
  const rows = Buffer.alloc(size * (size * channels + 1));
  for (let y = 0; y < size; y++) px.copy(rows, y * (size * channels + 1) + 1, y * size * channels, (y + 1) * size * channels);
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head[8] = 8;
  head[9] = bg ? 2 : 6;
  writeFileSync(
    new URL(`../assets/images/${name}.png`, import.meta.url),
    Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]),
  );
}

const light = (phase) => palettes[phase].light.cta;
const dark = (phase) => palettes[phase].dark.cta;
const white = () => '#ffffff';
const cream = palettes.still.light.bg;

draw('icon', { size: 1024, ring: 0.3, color: light, bg: cream });
draw('icon-dark', { size: 1024, ring: 0.3, color: dark });
draw('icon-tinted', { size: 1024, ring: 0.3, color: white });
// Android may crop an adaptive icon to the middle 61%.
draw('android-icon-foreground', { size: 1024, ring: 0.235, color: light });
draw('android-icon-monochrome', { size: 1024, ring: 0.235, color: white });
draw('splash-icon', { size: 512, ring: 0.42, color: light });
draw('splash-icon-dark', { size: 512, ring: 0.42, color: dark });
draw('notification-icon', { size: 96, ring: 0.38, color: white, count: 8, today: 2 });
draw('favicon', { size: 48, ring: 0.38, color: light, count: 8, today: 2 });
