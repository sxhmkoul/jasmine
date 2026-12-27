// The pictures for a bleeding day: a soft drop, and a rose for anyone who prefers it.
import * as THREE from 'three';
const q = new URLSearchParams(location.hash.slice(1));
const SHAPE = q.get('shape') || 'drop', SIZE = 720, OUT = +(q.get('size') || 132), PASSES = +(q.get('n') || 96), V = +(q.get('v') || 1.2), DARK = q.get('dark') === '1';
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
renderer.setPixelRatio(1); renderer.setSize(SIZE, SIZE); renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
document.body.append(renderer.domElement);
const scene = new THREE.Scene();

// A dim room with one window at the upper left.
const room = new THREE.Scene(); room.background = new THREE.Color('#8a6a60');
const pane = (w, h, x, y, z, power) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power * .97, power * .92), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
pane(4.2, 4.6, -5, 5, 5.4, 7);
const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(room, .09).texture;

const group = new THREE.Group(); scene.add(group);
const mix = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));

function drop() {
  // A plump drop with a round tip, matte like the pill. Dark, glossy or pointed, it looks like a horror film.
  const N = 420, pts = [], K = +(q.get('k') || 1.05), T = +(q.get('t') || .5), side = (t) => [.88 * Math.sin(t) * Math.sin(t / 2) ** K, Math.cos(t)];
  // The tip is a small ball that meets the side at a tangent.
  const [r0, y0] = side(T), [r1, y1] = side(T + .001), lean = Math.atan2(r1 - r0, y0 - y1), ball = r0 / Math.cos(lean), top = y0 - ball * Math.sin(lean);
  for (let i = 0; i < 60; i++) { const a = Math.PI / 2 - (Math.PI / 2 - lean) * i / 60; pts.push(new THREE.Vector2(Math.max(1e-5, ball * Math.cos(a)), top + ball * Math.sin(a))); }
  for (let i = 0; i <= N; i++) { const [x, y] = side(T + (Math.PI - T) * i / N); pts.push(new THREE.Vector2(Math.max(1e-5, x), y)); }
  const geo = new THREE.LatheGeometry(pts.reverse(), 360); geo.computeVertexNormals();
  group.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: q.get('color') || (DARK ? '#e0657a' : '#ad3149'), roughness: .85, specularIntensity: .25, sheen: .3, sheenRoughness: .7, sheenColor: '#ffd6da', envMapIntensity: 0 })));
}

function rose() {
  // Petals set round a tight bud at the golden angle. The first ones wrap the middle; the later ones are wider apart, lower, and curl outward.
  const N = +(q.get('petals') || 24), U = 48, W = 40, pos = [], col = [], idx = [];
  const inner = new THREE.Color(DARK ? '#7d1016' : '#3d0408'), outer = new THREE.Color(DARK ? '#f5574b' : '#bd1c26');
  for (let k = 0; k < N; k++) {
    const g = k / (N - 1), base = .05 + .60 * g ** .85, half = 1.75 - .95 * g ** .6, high = .98 - .42 * g ** 1.3, turn = k * 2.399963, curl = .05 + .34 * g ** 1.2, first = pos.length / 3;
    for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) {
      const u = i / U * 2 - 1, v = j / W, wide = Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, v * 2.2)) ** 2)) * .55 + .45;
      const tip = .22 + .78 * (1 - Math.abs(u) ** 3.6) ** .62 + .02 * Math.cos(u * 5 + k), h = v * tip, over = Math.max(0, v - .62) / .38;
      // One edge of each petal sits a little inside the other, which draws the spiral in the middle.
      const rad = base * h ** .42 * (1 + .16 * u) + curl * over ** 2 * (1 - .35 * u * u), a = turn + u * half * wide;
      pos.push(rad * Math.cos(a), rad * Math.sin(a), high * h - curl * .55 * over ** 3);
      const c = mix(inner, outer, (.12 + .88 * v ** 1.5) * (.62 + .38 * g)); col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const p = first + j * (U + 1) + i, d = p + U + 1; idx.push(p, p + 1, d, p + 1, d + 1, d); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .78, sheen: .35, sheenRoughness: .5, sheenColor: '#ff9d8f', envMapIntensity: .3, side: THREE.DoubleSide }));
  m.position.z = -.45; group.add(m);
}
SHAPE === 'rose' ? rose() : drop();
group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = SHAPE === 'rose'; });

const cam = new THREE.OrthographicCamera(-V, V, V, -V, .1, 30), tilt = +(q.get('tilt') || 0) * Math.PI / 180;
cam.position.set(0, -10 * Math.sin(tilt), 10 * Math.cos(tilt)); cam.lookAt(0, 0, 0); 
const cy = +(q.get('cy') || 0); cam.position.y += cy;
scene.add(SHAPE === 'rose' ? new THREE.HemisphereLight('#fffdf6', '#8a6a58', .85) : new THREE.HemisphereLight('#fffdf6', '#e6b0b4', 2));
const key = new THREE.DirectionalLight('#fffaf0', SHAPE === 'rose' ? 2.3 : 1.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 20 }); key.shadow.bias = -.002; key.shadow.normalBias = .01; scene.add(key);

// A soft window light: many shadowed passes with the light moved a little, averaged.
const acc = new Float32Array(SIZE * SIZE * 4), buf = new Uint8Array(SIZE * SIZE * 4), gl = renderer.getContext();
for (let n = 0; n < PASSES; n++) {
  const a = n * 2.399963, r = Math.sqrt((n + .5) / PASSES) * 2.6; key.position.set(-3.6 + r * Math.cos(a), 4.4 + r * Math.sin(a), 6.6 + r * .4 * Math.sin(a * 1.7));
  cam.setViewOffset(SIZE, SIZE, hash(n, 1) - .5, hash(n, 2) - .5, SIZE, SIZE);
  renderer.render(scene, cam); gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA, gl.UNSIGNED_BYTE, buf); for (let i = 0; i < acc.length; i++) acc[i] += buf[i];
}
const out = document.createElement('canvas'); out.width = out.height = SIZE; const o = out.getContext('2d'), im = o.createImageData(SIZE, SIZE);
for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const s = ((SIZE - 1 - y) * SIZE + x) * 4, d = (y * SIZE + x) * 4, A = acc[s + 3] / PASSES; im.data[d + 3] = A; for (let k = 0; k < 3; k++) im.data[d + k] = A > 0 ? Math.min(255, acc[s + k] / PASSES * 255 / A) : 0; }
o.putImageData(im, 0, 0);
// Cut to the shape and centre it in a square, so every picture fills its box the same way.
let x0 = SIZE, y0 = SIZE, x1 = 0, y1 = 0; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (im.data[(y * SIZE + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const side = Math.max(x1 - x0, y1 - y0) + 1; let cut = document.createElement('canvas'); cut.width = cut.height = side; cut.getContext('2d').drawImage(out, (side - (x1 - x0 + 1)) / 2 - x0, (side - (y1 - y0 + 1)) / 2 - y0);
// Halve it until it is close to the final size: one big step would drop pixels.
for (let w = side; w > OUT;) { w = Math.max(OUT, Math.ceil(w / 2)); const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cut, 0, 0, w, w); cut = c; }
document.body.innerHTML = ''; const pre = document.createElement('pre'); pre.id = 'png'; pre.textContent = cut.toDataURL('image/png'); document.body.append(pre); document.title = 'done';
