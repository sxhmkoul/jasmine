// One pocket of a blister pack, seen from above, as a square that repeats without a seam. Options: pocket (0 = foil only), full, look (amber | silver), size, n (passes).
import * as THREE from 'three';
const q = new URLSearchParams(location.hash.slice(1));
const SIZE = +(q.get('size') || 192), FULL = q.get('full') !== '0', PASSES = +(q.get('n') || 64), SS = 3, W = SIZE * SS;
const LOOK = { amber: { foil: '#BC8226', wall: '#D07B3C', inner: '#5E380C', ring: '#A85A20', pill: '#F4E9C6', metal: .3, glow: '#ffd9a0' }, silver: { foil: '#B4BAC2', wall: '#B9C0C9', inner: '#59616C', ring: '#7F8893', pill: '#FBFAF6', metal: .3, glow: '#ffffff' } }[q.get('look') || 'amber'];
const V = 1.56; // half the pocket pitch, in pill radii
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// The dimple grid pressed into the foil. A whole number of dimples per tile keeps it seamless.
const N = 14, B = 1024, bc = document.createElement('canvas'); bc.width = bc.height = B; const b = bc.getContext('2d');
b.fillStyle = '#777'; b.fillRect(0, 0, B, B);
for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) { const x = (i + .5 + (j & 1 ? .5 : 0)) * B / N, y = (j + .5) * B / N, g = b.createRadialGradient(x, y, 0, x, y, B / N * .55); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(119,119,119,0)'); b.fillStyle = g; b.fillRect(x - B / N, y - B / N, 2 * B / N, 2 * B / N); }
const bump = new THREE.CanvasTexture(bc); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(3, 3); bump.anisotropy = 8;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, W); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
const lathe = (pts, seg = 160) => new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg).rotateX(Math.PI / 2);
const add = (geo, mat, cast) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !!cast; m.receiveShadow = true; scene.add(m); return m; };

const foil = add(new THREE.PlaneGeometry(6 * V, 6 * V), new THREE.MeshPhysicalMaterial({ color: LOOK.foil, roughness: .42, metalness: LOOK.metal, bumpMap: bump, bumpScale: 9 }));
foil.position.z = 0;
// Nine pockets, so the shadow and light of the neighbours reach into the middle tile.
if (q.get('pocket') !== '0') for (let gx = -1; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) {
  const at = (m) => m.position.set(gx * 2 * V, gy * 2 * V, m.position.z);
  // The floor of the pocket.
  const floor = add(new THREE.CircleGeometry(1.2, 96), new THREE.MeshPhysicalMaterial({ color: FULL ? LOOK.ring : LOOK.inner, roughness: .6 })); floor.position.z = .004; at(floor);
  if (FULL) {
    const BAND = .3, DOME = .13, E = .08, pts = []; for (let i = 0; i <= 40; i++) { const r = (1 - E) * i / 40; pts.push([r, BAND + DOME * (1 - (r / (1 - E)) ** 2)]); }
    for (let i = 1; i <= 10; i++) { const a = Math.PI / 2 * (1 - i / 10); pts.push([1 - E + E * Math.cos(a), BAND - E + E * Math.sin(a)]); } pts.push([1, 0]);
    const pill = add(lathe(pts.reverse()), new THREE.MeshPhysicalMaterial({ color: LOOK.pill, roughness: .75, sheen: .2, sheenColor: '#fff6da', specularIntensity: .4, side: THREE.DoubleSide }), true); at(pill);
  }
  // The wall of the bubble: coloured, half see-through, with a wet highlight.
  const wall = []; const top = FULL ? .5 : .2, rt = FULL ? 1.06 : 1.0; for (let i = 0; i <= 24; i++) { const t = i / 24; wall.push([1.24 - (1.24 - rt) * Math.sin(t * Math.PI / 2) ** .8, .01 + top * (1 - Math.cos(t * Math.PI / 2))]); }
  const w = add(lathe(wall), new THREE.MeshPhysicalMaterial({ color: LOOK.wall, transparent: true, opacity: FULL ? .62 : .6, roughness: .22, clearcoat: 1, clearcoatRoughness: .12, side: THREE.DoubleSide, depthWrite: false }), true); w.renderOrder = 2; at(w);
  if (!FULL) {
    // Pressed in from the front: the clear dome is crumpled and the foil behind it is torn open.
    const S = 72, R = 14, pos = [], idx = []; for (let i = 0; i <= R; i++) for (let k = 0; k < S; k++) { const r = i / R, a = k / S * 2 * Math.PI; const crease = Math.sin(a * 3 + 1.1) * .5 + Math.sin(a * 5 + 2.4) * .3 + Math.sin(a * 2) * .3; pos.push(r * Math.cos(a), r * Math.sin(a), .2 - .15 * (1 - r * r) + crease * .13 * r * r * (1 - r) * 4); }
    for (let i = 0; i < R; i++) for (let k = 0; k < S; k++) { const p = i * S + k, n = i * S + (k + 1) % S; idx.push(p, p + S, n, n, p + S, n + S); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const film = add(g, new THREE.MeshPhysicalMaterial({ color: LOOK.inner, transparent: true, opacity: .5, roughness: .3, clearcoat: .8, clearcoatRoughness: .25, side: THREE.DoubleSide, depthWrite: false })); film.renderOrder = 3; at(film);
  }
}
scene.add(new THREE.HemisphereLight('#fffdf6', LOOK.glow, 1.35)); scene.children.at(-1).position.set(-.3, .7, 1);
const key = new THREE.DirectionalLight('#fffaf0', 2.3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 24 }); key.shadow.bias = -.0015; key.shadow.normalBias = .01; scene.add(key);
const cam = new THREE.OrthographicCamera(-V, V, V, -V, .1, 30); cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
const acc = new Float32Array(W * W * 4), buf = new Uint8Array(W * W * 4), gl = renderer.getContext();
for (let n = 0; n < PASSES; n++) {
  const a = n * 2.399963, r = Math.sqrt((n + .5) / PASSES) * 2.6; key.position.set(-4.4 + r * Math.cos(a), 5.4 + r * Math.sin(a), 7 + r * .4 * Math.sin(a * 1.7));
  renderer.render(scene, cam); gl.readPixels(0, 0, W, W, gl.RGBA, gl.UNSIGNED_BYTE, buf); for (let i = 0; i < acc.length; i++) acc[i] += buf[i];
}
const out = document.createElement('canvas'); out.width = out.height = SIZE; const o = out.getContext('2d'), im = o.createImageData(SIZE, SIZE);
for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const d = (y * SIZE + x) * 4; for (let k = 0; k < 3; k++) { let v = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) v += acc[((W - 1 - y * SS - j) * W + x * SS + i) * 4 + k]; im.data[d + k] = v / PASSES / SS / SS; } im.data[d + 3] = 255; }
o.putImageData(im, 0, 0);
document.body.innerHTML = ''; const pre = document.createElement('pre'); pre.id = 'png'; pre.textContent = out.toDataURL('image/png'); document.body.append(pre);
