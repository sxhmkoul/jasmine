// Runs in the browser after flower.js: puts the flower on its backgrounds, lines up the frames, and draws the flat mark.
// The rendered pictures are images on the page, and `JOBS` is what to make. Each result comes back in a <pre> named after its file.
const CREAM = '#F9F3EA', LEAF = '#2F6B4A';
// A shadow has the colour of what it falls on, only darker. The pink one also falls on the near-black page of dark mode, so it is dark enough to vanish there.
const SHADE = { pink: ['#24090c', .34], white: ['#0b2417', .62] };
const pictures = {};
const canvas = (w, h, opaque) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { alpha: !opaque }); g.imageSmoothingQuality = 'high'; return [c, g]; };

/** The flower with its shadow, `n` pixels wide. The shadow fades out before the edge of its picture, so the edge never shows. */
function flower(name, n, { shadow = true, page } = {}) {
  const [c, g] = canvas(n, n);
  if (shadow) {
    const [shade, strength] = page || SHADE[name.split('-')[0]];
    g.globalAlpha = strength; g.drawImage(pictures[name + '-shadow'], 0, 0, n, n); g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-in'; g.fillStyle = shade; g.fillRect(0, 0, n, n);
    const soft = g.createRadialGradient(n / 2, n / 2, n * .38, n / 2, n / 2, n * .5); soft.addColorStop(0, '#000'); soft.addColorStop(1, 'transparent');
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = soft; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'source-over';
  }
  g.drawImage(pictures[name + '-object'], 0, 0, n, n); return c;
}
/** One colour: five petals that do not touch, and a dot. `r` is how far a petal reaches. */
function mark(g, x, y, r, color) {
  g.fillStyle = color;
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + .1 - k * 2 * Math.PI / 5, half = [], at = (s, w) => g.lineTo(x + r * (s * Math.cos(a) - w * Math.sin(a)), y - r * (s * Math.sin(a) + w * Math.cos(a)));
    for (let i = 0; i <= 90; i++) { const s = .2 + .8 * i / 90; half.push([s, .27 * Math.max(0, Math.sin(Math.PI * s ** 1.12)) ** .66]); }
    g.beginPath(); half.forEach(([s, w]) => at(s, w)); half.reverse().forEach(([s, w]) => at(s, -w)); g.fill();
  }
  g.beginPath(); g.arc(x, y, r * .115, 0, 7); g.fill();
}
/** WebP keeps every step of the transparency, which is most of the file. In a picture that moves, half the steps look the same, and fewer leave a visible edge. */
function coarse(c, g) {
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) d[i] = Math.round(d[i] / 2) * 2;
  g.putImageData(im, 0, 0); return c;
}
const KINDS = {
  /** All the moments of opening in one picture, row by row. */
  frames: ({ look, count, across, size }) => { const [c, g] = canvas(across * size, Math.ceil(count / across) * size); for (let i = 0; i < count; i++) g.drawImage(flower(`${look}-${i}`, size), i % across * size, Math.floor(i / across) * size); return coarse(c, g); },
  /** One moment in the middle of an empty square. `fill` is how much of it the picture takes. */
  still: ({ look, name, size, fill = 1, shadow }) => { const [c, g] = canvas(size, size), n = Math.round(size * fill); g.drawImage(flower(`${look}-${name}`, n, { shadow }), (size - n) / 2, (size - n) / 2); return c; },
  /** The flower on its own colour, square for a store or with round corners. */
  tile: ({ look, size, round = 0, fill = 1 }) => { const [c, g] = canvas(size, size, !round), n = size * fill; g.fillStyle = look === 'pink' ? CREAM : LEAF; g.beginPath(); g.roundRect(0, 0, size, size, size * round); g.fill(); g.clip(); g.drawImage(flower(look + '-icon', Math.round(n)), (size - n) / 2, (size - n) / 2 - size * .01, n, n); return c; },
  /** In grey, for the icon that iOS tints. */
  grey: ({ size }) => { const [c, g] = canvas(size, size); g.filter = 'grayscale(1) brightness(1.18)'; g.drawImage(flower('pink-icon', size, { shadow: false }), 0, 0); return c; },
  mark: ({ size, reach, color = '#fff' }) => { const [c, g] = canvas(size, size); mark(g, size / 2, size * .5 + size * reach * .04, size * reach, color); return c; },
};
// Without awaiting anything: headless Chrome hands the page back once its clock has run out, and that clock does not wait for a promise about a picture.
addEventListener('load', () => {
  const out = (id, text) => { const p = document.createElement('pre'); p.id = id; p.textContent = text; document.body.append(p); };
  try {
    for (const im of document.images) pictures[im.id] = im;
    for (const job of JOBS) out(job.file, KINDS[job.kind](job).toDataURL(job.file.endsWith('.webp') ? 'image/webp' : 'image/png', job.q || .88));
  } catch (e) { out('error', e.stack); }
});
