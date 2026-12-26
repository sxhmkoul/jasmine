import * as THREE from 'three';
const q = new URLSearchParams(location.hash.slice(1));
const SIZE = +(q.get('size') || 1024), MARK = q.get('mark') !== '0', TILT = +(q.get('tilt') || 32), SPIN = +(q.get('spin') || -10), SHADOW = q.get('shadow') !== '0', PASSES = +(q.get('n') || 96);
const COLOR = q.get('color') || '#F8ECC0';

// Height map of the pressed mark. 1 = untouched face, 0 = bottom of the groove.
const M = 2048, hm = document.createElement('canvas'); hm.width = hm.height = M;
const c = hm.getContext('2d', { willReadFrequently: true });
c.fillStyle = '#fff'; c.fillRect(0, 0, M, M);
if (MARK) {
  c.translate(M / 2, M / 2); c.scale(M / 2, M / 2); c.strokeStyle = '#000'; c.lineWidth = +(q.get('line') || 0.03); c.lineJoin = 'round'; c.lineCap = 'round';
  const R = 0.70; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c[i ? 'lineTo' : 'moveTo'](R * Math.cos(a), R * 0.97 * Math.sin(a)); } c.closePath(); c.stroke();
  const h = 0.215, w = 0.135;
  c.beginPath(); c.moveTo(-0.25 - w, -h); c.lineTo(-0.25 + w * .25, -h); c.quadraticCurveTo(-0.25 + w, -h, -0.25 + w, -h + w * .8); c.lineTo(-0.25 + w, h - w * .8); c.quadraticCurveTo(-0.25 + w, h, -0.25 + w * .25, h); c.lineTo(-0.25 - w, h); c.closePath(); c.stroke();
  c.beginPath(); c.roundRect(0.25 - w, -h, 2 * w, 2 * h, w * .8); c.stroke();
  c.setTransform(1, 0, 0, 1, 0, 0);
}
// slit=1: a score line across the pill, wide and deep enough to read at 12 points. It fades out before the edge.
const SLIT = q.get('slit') === '1';
if (SLIT) { const fade = c.createLinearGradient(0, 0, M, 0); for (const [at, tone] of [[.05, '#fff'], [.16, '#000'], [.84, '#000'], [.95, '#fff']]) fade.addColorStop(at, tone); c.strokeStyle = fade; c.lineCap = 'butt'; c.lineWidth = +(q.get('line') || .13) * M / 2; c.beginPath(); c.moveTo(0, M / 2); c.lineTo(M, M / 2); c.stroke(); }
const soft = document.createElement('canvas'); soft.width = soft.height = M; const sc = soft.getContext('2d', { willReadFrequently: true }); sc.filter = 'blur(7px)'; sc.drawImage(hm, 0, 0);
const px = sc.getImageData(0, 0, M, M).data;
const mark = (x, y) => { const u = Math.min(M - 2, Math.max(0, (x * .5 + .5) * (M - 1))), v = Math.min(M - 2, Math.max(0, (.5 - y * .5) * (M - 1))); const i = u | 0, j = v | 0, f = u - i, g = v - j, a = (I, J) => px[(J * M + I) * 4] / 255; return (a(i, j) * (1 - f) + a(i + 1, j) * f) * (1 - g) + (a(i, j + 1) * (1 - f) + a(i + 1, j + 1) * f) * g; };
// Value noise for the slightly uneven film coat.
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const coat = (x, y) => (noise(x * 26, y * 26) * .5 + noise(x * 60, y * 60) * .3 + noise(x * 130, y * 130) * .2 - .5);

// Profile: a shallow dome, a small rounded shoulder and a straight band, as in the photo. Radius 1.
const BAND = 0.20, DOME = 0.15, EDGE = 0.07;
const prof = []; const ri = 1 - EDGE;
const dome = (r) => BAND + DOME * (1 - (r / ri) ** 2);
const NR = 330; for (let i = 0; i <= NR; i++) { const r = ri * i / NR; prof.push([r, dome(r), true]); }
const slope = Math.atan(2 * DOME / ri); for (let i = 1; i <= 14; i++) { const a = Math.PI / 2 - slope - (Math.PI / 2 - slope) * i / 14; const a0 = Math.PI / 2 - slope; prof.push([ri + EDGE * (Math.cos(a) - Math.cos(a0)) / (1 - Math.cos(a0)), BAND + EDGE * (Math.sin(a) - Math.sin(a0)) / Math.sin(a0) , false]); }
for (let i = 1; i <= 8; i++) prof.push([1, (BAND - EDGE) - (2 * BAND - EDGE) * i / 8, false]);
prof.push([.93, -BAND - .06, false]); prof.push([0, -BAND - DOME, false]);
const NA = 1100, pos = [], idx = [];
for (const [r, z, face] of prof) for (let k = 0; k < NA; k++) { const a = k / NA * 2 * Math.PI, x = r * Math.cos(a), y = r * Math.sin(a); let h = z; if (face) h += -(1 - mark(x, y)) * +(q.get('deep') || 0.022) + coat(x, y) * 0.0026; pos.push(x, y, h); }
for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < NA; k++) { const a = i * NA + k, b = i * NA + (k + 1) % NA, d = a + NA, e = b + NA; idx.push(a, d, b, b, d, e); }
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
renderer.setPixelRatio(1); renderer.setSize(SIZE, SIZE); renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
const pill = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: COLOR, roughness: .72, metalness: 0, sheen: .25, sheenRoughness: .8, sheenColor: '#fff6da', specularIntensity: .45, side: THREE.DoubleSide }));
pill.castShadow = pill.receiveShadow = true; pill.rotation.z = SPIN * Math.PI / 180; scene.add(pill);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ color: '#2a1c0c', opacity: .26 })); floor.position.z = -BAND - DOME * .75; floor.receiveShadow = true; if (SHADOW) scene.add(floor);
const V = +(q.get('v') || 1.55), cam = new THREE.OrthographicCamera(-V, V, V, -V, .1, 30); const t = TILT * Math.PI / 180; cam.position.set(0, -10 * Math.sin(t), 10 * Math.cos(t)); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.position.y -= .0; 
scene.add(new THREE.HemisphereLight('#fffdf6', '#dcc39a', 1.5)); scene.children.at(-1).position.set(-.3, .7, 1);
const key = new THREE.DirectionalLight('#fffaf0', 2.25); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 20 }); key.shadow.bias = -.0012; key.shadow.normalBias = .004; scene.add(key);
const fill = new THREE.DirectionalLight('#ffe9cf', .35); fill.position.set(5, -4, 3); scene.add(fill);
// A soft window light: many shadowed passes with the light moved a little, averaged.
const acc = new Float32Array(SIZE * SIZE * 4), buf = new Uint8Array(SIZE * SIZE * 4), gl = renderer.getContext();
for (let n = 0; n < PASSES; n++) {
  const a = n * 2.399963, r = Math.sqrt((n + .5) / PASSES) * 3.1; key.position.set(-3.6 + r * Math.cos(a), 4.4 + r * Math.sin(a), 6.6 + r * .4 * Math.sin(a * 1.7));
  cam.setViewOffset(SIZE, SIZE, hash(n, 1) - .5, hash(n, 2) - .5, SIZE, SIZE);
  renderer.render(scene, cam); gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA, gl.UNSIGNED_BYTE, buf); for (let i = 0; i < acc.length; i++) acc[i] += buf[i];
}
const out = document.createElement('canvas'); out.width = out.height = SIZE; const o = out.getContext('2d'), im = o.createImageData(SIZE, SIZE);
for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const s = ((SIZE - 1 - y) * SIZE + x) * 4, d = (y * SIZE + x) * 4, A = acc[s + 3] / PASSES; im.data[d + 3] = A; for (let k = 0; k < 3; k++) im.data[d + k] = A > 0 ? Math.min(255, acc[s + k] / PASSES * 255 / A) : 0; }
o.putImageData(im, 0, 0);
// edge=1: a thin dark rim and a short shadow, so a pale pill the size of a fingernail still stands out on a pale page.
if (q.get('edge') === '1') {
  const copy = document.createElement('canvas'); copy.width = copy.height = SIZE; copy.getContext('2d').drawImage(out, 0, 0);
  const u = SIZE / 30; o.clearRect(0, 0, SIZE, SIZE); o.filter = `drop-shadow(0 0 ${.55 * u}px rgba(84,58,20,.9)) drop-shadow(0 ${.9 * u}px ${.9 * u}px rgba(42,28,12,.35))`; o.drawImage(copy, 0, 0);
}
document.body.innerHTML = ''; const pre = document.createElement('pre'); pre.id = 'png'; pre.textContent = out.toDataURL('image/png'); document.body.append(pre); document.title = 'done';
