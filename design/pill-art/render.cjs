// Renders the images in app/assets/images/pack and app/assets/images/period with three.js in headless Chrome. The app ships the pictures, never the 3D engine.
// Usage: npm install --ignore-scripts, then npm run render. Set CHROME if Chrome is somewhere else.
const { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), url = require('url');
const esbuild = require('esbuild');
const OUT = path.join(__dirname, '../../app/assets/images/pack');
const PERIOD = path.join(__dirname, '../../app/assets/images/period');
// The reminder's pop-up is native Android and reads its pictures from its own module.
const POPUP = path.join(__dirname, '../../app/modules/ring/android/src/main/res/drawable-nodpi');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const JOBS = [
  ['strip', 'amber-full', 'look=amber'],
  ['strip', 'amber-empty', 'look=amber&full=0'],
  ['strip', 'amber-foil', 'look=amber&pocket=0'],
  ['strip', 'silver-full', 'look=silver'],
  ['strip', 'silver-empty', 'look=silver&full=0'],
  ['strip', 'silver-foil', 'look=silver&pocket=0'],
  ['pill', 'yasmin', 'mark=1&shadow=0&v=1.06&tilt=16&size=168&line=0.05&deep=0.04&color=%23F4E9C6'],
  ['pill', 'white', 'mark=0&shadow=0&v=1.06&tilt=16&size=168&color=%23FBFAF6'],
  // The pills on the day ring, drawn at 28 points or less. The imprint looks like a face that small, so they have a score line instead.
  ['pill', 'dot-yellow', 'mark=0&slit=1&line=0.17&deep=0.1&spin=35&shadow=0&edge=1&v=1.16&tilt=16&size=104'],
  ['pill', 'dot-white', 'mark=0&slit=1&line=0.17&deep=0.1&spin=35&shadow=0&edge=1&v=1.16&tilt=16&size=104&color=%23FBFAF6'],
  // A bleeding day: the drop, and the rose for anyone who picks it in Settings. The small rose has fewer petals, so they stay apart.
  ...['drop', 'rose'].flatMap((shape) => ['', '-dark'].flatMap((mode) => {
    const look = `shape=${shape}${mode && '&dark=1'}${shape === 'rose' ? '&tilt=24&v=1.15' : '&v=1.05'}`;
    return [['mark', shape + mode, look + '&size=132', PERIOD], ['mark', shape + '-small' + mode, look + '&size=72' + (shape === 'rose' ? '&petals=13' : ''), PERIOD]];
  })),
  ['pill', 'ring_pill_yellow', 'mark=1&size=840', POPUP],
  ['pill', 'ring_pill_white', 'mark=0&size=840&color=%23FBFAF6', POPUP],
];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pill-art-'));
for (const dir of [OUT, PERIOD, POPUP]) fs.mkdirSync(dir, { recursive: true });
for (const s of ['strip', 'pill', 'mark']) {
  esbuild.buildSync({ entryPoints: [path.join(__dirname, s + '.js')], bundle: true, format: 'iife', outfile: path.join(tmp, s + '.bundle.js'), logLevel: 'error' });
  fs.writeFileSync(path.join(tmp, s + '.html'), `<!doctype html><body><script src="${s}.bundle.js"></script>`);
}
// Name pictures to render only those: node render.cjs dot-yellow dot-white
const only = process.argv.slice(2);
for (const [scene, name, options, dir = OUT] of JOBS.filter((j) => !only.length || only.includes(j[1]))) {
  const page = url.pathToFileURL(path.join(tmp, scene + '.html')).href + '#' + options;
  const dom = execFileSync(CHROME, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-networking', '--user-data-dir=' + path.join(tmp, 'profile'), '--virtual-time-budget=600000', '--timeout=200000', '--dump-dom', page], { maxBuffer: 1 << 28, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const png = dom.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);
  if (!png) throw new Error(`${name}: no picture came back`);
  fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(png[1], 'base64'));
  console.log(name, fs.statSync(path.join(dir, name + '.png')).size, 'bytes');
}
