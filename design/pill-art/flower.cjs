// Makes everything that shows Jasmine's flower: the app icons, the start screen, the opening, and the flat mark.
// Usage: npm install --ignore-scripts, then npm run flower. Rendering takes some minutes, and the renders are kept in .renders, so
// `npm run flower` is quick after a change to flower-cut.js. Delete .renders after a change to flower.js. New icons need a new native build.
const { execFile } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), url = require('url');
const esbuild = require('esbuild');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const KEEP = path.join(__dirname, '.renders'), APP = path.join(__dirname, '../../app/'), IMAGES = 'assets/images/', RES = 'modules/ring/android/src/main/res/';
/** The app and the pop-up count on these numbers: src/components/opening.tsx and Pictures.kt. */
const COUNT = 30, ACROSS = 5, FRAME = 440;

const RENDERS = ['pink', 'white'].flatMap((look) => [
  // The flower starts a little slowly.
  ...Array.from({ length: COUNT }, (_, i) => [`${look}-${i}`, `look=${look}&o=${((i / (COUNT - 1)) ** 1.2).toFixed(4)}&size=${FRAME}&n=110`]),
  [look + '-bud', `look=${look}&o=0.0&size=880`],
  [look + '-open', `look=${look}&size=880`],
  [look + '-icon', `look=${look}&v=1.4&size=1024`],
]);
const JOBS = [
  ...['pink', 'white'].flatMap((look) => [
    { kind: 'frames', look, count: COUNT, across: ACROSS, size: FRAME, q: .78, file: `${RES}drawable-nodpi/jasmine_${look}_frames.webp` },
    // Sharp, for the moments when it stands still.
    { kind: 'still', look, name: 'bud', size: 750, file: `${RES}drawable-nodpi/jasmine_${look}_bud.webp` },
    { kind: 'still', look, name: 'open', size: 750, file: `${RES}drawable-nodpi/jasmine_${look}_open.webp` },
    { kind: 'tile', look, size: 168, round: .24, file: `${IMAGES}flower/${look}.png` },
  ]),
  // The start screen of the white flower. Android draws it 288 points wide, and the bud is 214 points as in opening.tsx.
  { kind: 'still', look: 'white', name: 'bud', size: 1152, fill: 214 / 288, file: `${RES}drawable-nodpi/jasmine_white_start.webp` },
  { kind: 'still', look: 'pink', name: 'bud', size: 880, file: IMAGES + 'splash-icon.png' },
  { kind: 'tile', look: 'pink', size: 1024, file: IMAGES + 'icon.png' },
  { kind: 'still', look: 'pink', name: 'icon', size: 1024, shadow: false, file: IMAGES + 'icon-dark.png' },
  { kind: 'grey', size: 1024, file: IMAGES + 'icon-tinted.png' },
  // Android shows the middle two thirds of an adaptive icon, and may cut that to a circle.
  { kind: 'still', look: 'pink', name: 'icon', size: 1024, fill: .667, file: IMAGES + 'android-icon-foreground.png' },
  { kind: 'still', look: 'white', name: 'icon', size: 432, fill: .667, file: `${RES}mipmap-xxxhdpi/jasmine_white_foreground.webp`, q: .95 },
  { kind: 'tile', look: 'white', size: 192, round: .22, file: `${RES}mipmap-xxxhdpi/jasmine_white.png` },
  { kind: 'mark', size: 1024, reach: .235, file: IMAGES + 'android-icon-monochrome.png' },
  { kind: 'mark', size: 432, reach: .235, file: `${RES}mipmap-xxxhdpi/jasmine_mark.png` },
  { kind: 'mark', size: 96, reach: .45, file: IMAGES + 'notification-icon.png' },
  { kind: 'mark', size: 84, reach: .48, file: IMAGES + 'mark.png' },
  { kind: 'tile', look: 'pink', size: 96, round: .24, file: IMAGES + 'favicon.png' },
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flower-'));
function chrome(html, hash = '', who = 0) {
  const page = path.join(tmp, `${who}.html`); fs.writeFileSync(page, html);
  const args = ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-networking', '--user-data-dir=' + path.join(tmp, 'profile' + who), '--virtual-time-budget=600000', '--timeout=280000', '--dump-dom', url.pathToFileURL(page).href + '#' + hash];
  return new Promise((ok, fail) => execFile(CHROME, args, { maxBuffer: 1 << 29, encoding: 'utf8' }, (err, dom) => (err ? fail(err) : ok(dom))));
}
function save(dom, id, to) {
  const at = dom.indexOf(`<pre id="${id}">data:image/`), from = dom.indexOf(',', at) + 1;
  if (at < 0) throw new Error(`${id}: no picture came back. ${dom.slice(dom.indexOf('<pre id="error">')).slice(0, 400)}`);
  fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, Buffer.from(dom.slice(from, dom.indexOf('<', from)), 'base64'));
}
(async () => {
  const scene = esbuild.buildSync({ entryPoints: [path.join(__dirname, 'flower.js')], bundle: true, format: 'iife', write: false, logLevel: 'error' }).outputFiles[0].text.replaceAll('</script', '<\\/script');
  const left = RENDERS.filter(([name]) => !fs.existsSync(path.join(KEEP, name + '-shadow.png')));
  await Promise.all([1, 2, 3].map(async (who) => {
    for (let r; (r = left.shift());) { const dom = await chrome(`<!doctype html><body><script>${scene}</script>`, r[1], who); for (const part of ['object', 'shadow']) save(dom, part, path.join(KEEP, `${r[0]}-${part}.png`)); console.log(r[0]); }
  }));
  const images = RENDERS.flatMap(([name]) => ['object', 'shadow'].map((part) => `<img hidden id="${name}-${part}" src="data:image/png;base64,${fs.readFileSync(path.join(KEEP, `${name}-${part}.png`), 'base64')}">`)).join('');
  const dom = await chrome(`<!doctype html><body>${images}<script>const JOBS = ${JSON.stringify(JOBS)};\n${fs.readFileSync(path.join(__dirname, 'flower-cut.js'), 'utf8')}</script>`);
  for (const { file } of JOBS) { save(dom, file, path.join(APP, file)); console.log(file, fs.statSync(path.join(APP, file)).size, 'bytes'); }
})().catch((e) => { console.error(e); process.exit(1); });
