// Writes assets/sounds/watch_beep.wav: four short beeps, once a second, in the style of a digital watch alarm.
// It is whole seconds long, so the Android reminder can repeat it without a gap (modules/ring).
// Run with `node scripts/make-beep.mjs`. A new sound needs a new native build and a new Android channel id.
import { writeFileSync } from 'node:fs';

const RATE = 32000;
const TONE = 4096; // Hz: 32768 Hz watch crystal divided by 8
const ON = 0.0625;
const GAP = 0.0625;
const BEEPS = 4;
const SECONDS = 8;
const EDGE = 0.002; // fade each beep in and out so it does not click

const samples = new Float64Array(SECONDS * RATE);
for (let second = 0; second < SECONDS; second++) {
  for (let beep = 0; beep < BEEPS; beep++) {
    const start = second + beep * (ON + GAP);
    for (let i = 0; i < ON * RATE; i++) {
      const t = i / RATE;
      const w = 2 * Math.PI * TONE * t;
      const edge = Math.min(1, t / EDGE, (ON - t) / EDGE);
      // Fundamental plus third harmonic: the thin, square-ish tone of a piezo buzzer.
      samples[Math.round(start * RATE) + i] = edge * (Math.sin(w) + Math.sin(3 * w) / 3);
    }
  }
}
const peak = samples.reduce((m, s) => Math.max(m, Math.abs(s)), 0);
const data = Buffer.alloc(samples.length * 2);
samples.forEach((s, i) => data.writeInt16LE(Math.round((s / peak) * 0.8 * 32767), i * 2));

const head = Buffer.alloc(44);
head.write('RIFF', 0);
head.writeUInt32LE(36 + data.length, 4);
head.write('WAVEfmt ', 8);
head.writeUInt32LE(16, 16);
head.writeUInt16LE(1, 20); // PCM
head.writeUInt16LE(1, 22); // mono
head.writeUInt32LE(RATE, 24);
head.writeUInt32LE(RATE * 2, 28);
head.writeUInt16LE(2, 32);
head.writeUInt16LE(16, 34);
head.write('data', 36);
head.writeUInt32LE(data.length, 40);
writeFileSync(new URL('../assets/sounds/watch_beep.wav', import.meta.url), Buffer.concat([head, data]));
