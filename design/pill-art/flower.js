// Jasmine's flower in soft clay, at one moment of opening: o=0 is the closed bud and o=1 the open flower.
// Returns two pictures: the flower on nothing, and the shadow it drops on whatever is behind it.
import * as THREE from 'three';
const q = new URLSearchParams(location.hash.slice(1));
const SIZE = +(q.get('size') || 1024), PASSES = +(q.get('n') || 220), VIEW = +(q.get('v') || 1.2), O = +(q.get('o') || 1);
const LOOKS = {
  pink: { deep: '#e34d8a', mid: '#fb9cc3', tip: '#ffc2da', eye: '#cf3a77', rim: '#f283ae', gold: '#ffc23d', bounce: '#ff9dba' },
  white: { deep: '#f3a9b4', mid: '#fff3ea', tip: '#fffaf3', eye: '#e98f8f', rim: '#fbd3cf', gold: '#fbb733', bounce: '#ffd0b8' },
};
const look = LOOKS[q.get('look') || 'pink'];
const rnd = (n, k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const C = (h) => new THREE.Color(h);
const mix = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
renderer.setSize(16, 16); renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const clay = (extra = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, specularIntensity: .6, sheen: .35, sheenRoughness: .6, sheenColor: '#ffffff', envMapIntensity: 0, side: THREE.DoubleSide, ...extra });
const paint = (g, f) => { const p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i)); c.push(k.r, k.g, k.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };

/** A closed, puffy petal: `spine(s)` gives [along, height] and `wide(s)` half its width. `furl` 1 is wrapped into the bud. */
function petal({ spine, wide, thick, color, furl }) {
  const M = 400, bent = [], shutAt = [];
  if (furl) {
    // Furled, it stands up along the stem and wraps round it. The angles are blended, so its length never changes.
    const flat = spine, step = .97 / M; let x = .06, h = .02, xc = .06;
    for (let m = 0; m <= M; m++) {
      const v = m / M, [a1, b1] = flat(Math.max(0, v - .003)), [a2, b2] = flat(Math.min(1, v + .003)), lies = Math.atan2(b2 - b1, a2 - a1), up = (50 + 84 * v ** 1.05) * Math.PI / 180, e = lies + (up - lies) * furl;
      bent.push([x, h]); shutAt.push(xc); x += Math.cos(e) * step; h += Math.sin(e) * step; xc += Math.cos(up) * step;
    }
    spine = (v) => { const f = Math.min(M - 1e-6, Math.max(0, v * M)), i = Math.floor(f), t = f - i; return [bent[i][0] + (bent[i + 1][0] - bent[i][0]) * t, bent[i][1] + (bent[i + 1][1] - bent[i][1]) * t]; };
  }
  const S = 150, A = 112, pos = [], col = [], idx = [];
  for (let j = 0; j <= S; j++) {
    const s = 1 - (1 - j / S) ** 1.7, [l, h] = spine(s), [l2, h2] = spine(Math.min(1, s + .002)), [l1, h1] = spine(Math.max(0, s - .002));
    const len = Math.hypot(l2 - l1, h2 - h1) || 1, nx = -(h2 - h1) / len, nz = (l2 - l1) / len, w = wide(s), th = thick(s);
    for (let i = 0; i < A; i++) {
      const a = i / A * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a), t = Math.sign(ca) * Math.abs(ca) ** .86, up = Math.sign(sa) * Math.abs(sa) ** .8, across = t * w;
      // Cupped, with a soft crease down the middle and a slight turn, like a pinwheel.
      const fold = .17 * w * t * t - (sa > 0 ? 1 : .4) * .02 * Math.exp(-((t / .17) ** 2)) * Math.min(1, w * 4) * smooth(1, .72, s) + .15 * across * smooth(0, .5, s);
      let side = across + .05 * s * s, off = up * th * (1 - .45 * furl) + fold * (1 - furl);
      if (furl) {
        const R = Math.max(.075, shutAt[Math.round(s * M)]), k = furl / R, phi = k * across + furl * furl * 1.5 * s;
        side = Math.sin(phi) / k + .05 * s * s * (1 - furl); off += (1 - Math.cos(phi)) / k + furl * across * .2;
      }
      pos.push(l + nx * off, side, h + nz * off); const c = color(s, t); col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < S; j++) for (let i = 0; i < A; i++) { const p = j * A + i, n = j * A + (i + 1) % A; idx.push(p, n, p + A, n, n + A, p + A); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, clay());
}

const ease = (x) => 1 - (1 - x) ** 2.6, f = new THREE.Group(), [deep, mid, tip] = [look.deep, look.mid, look.tip].map(C); scene.add(f);
for (let k = 0; k < 5; k++) {
  // Each petal starts a little after the one before it.
  const shut = 1 - ease(Math.min(1, Math.max(0, (O - k * .05) / .8))), z = shut < .002 ? 0 : shut;
  const m = petal({
    // Out of the throat, up over a soft shoulder, then slightly down again at the tip.
    spine: (s) => [.06 + .97 * s, .17 * Math.sin(s * Math.PI * .86) - .05 * s * s + .03],
    wide: (s) => .322 * (Math.sin(Math.PI * s ** 1.12) ** .66 + .22 * (1 - s) ** 5) + .0001,
    thick: (s) => .1 * (1 - s ** 7) ** .5 * (.62 + .38 * smooth(0, .4, s)) + .0001,
    color: (s, t) => mix(mix(mix(mix(deep, mid, smooth(.02, .42, s)), tip, smooth(.35, .95, s) * .9 + .25 * Math.abs(t) ** 3), deep, .16 * Math.exp(-((t / .13) ** 2)) * smooth(.85, .3, s)), deep, z * (.62 - .3 * s)),
    furl: z,
  });
  m.rotation.z = Math.PI / 2 - z * 1.2 - k * 2 * Math.PI / 5; f.add(m);
}
// The throat: a soft ring with a golden middle.
const eye = C(look.eye), rim = C(look.rim), gold = C(look.gold), lip = new THREE.TorusGeometry(.118, .047, 48, 160), P = lip.attributes.position;
for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), k = 1 + .09 * Math.cos(5 * (Math.atan2(y, x) - Math.PI / 2)); P.setXY(i, x * k, y * k); } lip.computeVertexNormals();
const ring = new THREE.Mesh(paint(lip, (x, y) => mix(eye, rim, smooth(.07, .15, Math.hypot(x, y)))), clay()); ring.position.z = .115; f.add(ring);
const well = new THREE.Mesh(paint(new THREE.SphereGeometry(.1, 48, 32), () => eye), clay()); well.position.z = .06; well.scale.z = .5; f.add(well);
for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3 + .5, g = new THREE.Mesh(paint(new THREE.SphereGeometry(.047, 40, 32), (x, y, z) => mix(C('#ee8d16'), gold, smooth(-.02, .035, z))), clay({ roughness: .45 })); g.position.set(.036 * Math.cos(a), .036 * Math.sin(a), .135 + .012 * i); g.scale.z = 1.15; f.add(g); }
// It turns from standing upright to facing you as it opens.
const e = ease(O); f.position.y = -.42 + .36 * e; f.rotation.set(-.95 + .75 * e, .16 * e, .1); f.scale.setScalar(1.15 - .15 * e);
f.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

const cam = new THREE.OrthographicCamera(-VIEW, VIEW, VIEW, -VIEW, .1, 40); cam.position.set(0, 0, 12);
// Light from a window at the upper left, and from every side of a bright room. Each pass uses one direction of each.
const lamp = (color, power) => { const l = new THREE.DirectionalLight(color, power); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 1, far: 24 }); l.shadow.bias = -.0015; l.shadow.normalBias = .012; scene.add(l); return l; };
const key = lamp('#fff6ea', 2.1), dome = lamp('#fff4f2', 1.75), fill = new THREE.HemisphereLight('#ffffff', look.bounce, .85); scene.add(fill);

const opt = { type: THREE.FloatType, format: THREE.RGBAFormat, colorSpace: THREE.NoColorSpace };
const shot = new THREE.WebGLRenderTarget(SIZE, SIZE, opt);
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene();
quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: shot.texture } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=texture2D(t,u);}', blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false })));
function gather() {
  const sum = new THREE.WebGLRenderTarget(SIZE, SIZE, opt); renderer.setRenderTarget(sum); renderer.clear();
  for (let n = 0; n < PASSES; n++) {
    const a = n * 2.399963, r = Math.sqrt((n + .5) / PASSES) * 2.4; key.position.set(-4.2 + r * Math.cos(a), 5.4 + r * Math.sin(a), 7.2 + r * .5 * Math.sin(a * 1.7));
    const m = (n * 7) % PASSES, b = m * 2.399963 + 1, z = Math.sqrt(1 - (m + .5) / PASSES * .96), p = Math.sqrt(1 - z * z); dome.position.set(p * Math.cos(b), p * Math.sin(b) + .35, z).normalize().multiplyScalar(10);
    cam.setViewOffset(SIZE, SIZE, rnd(n, 1) - .5, rnd(n, 2) - .5, SIZE, SIZE);
    renderer.setRenderTarget(shot); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam);
    renderer.setRenderTarget(sum); renderer.autoClear = false; renderer.render(quadScene, quadCam); renderer.autoClear = true;
  }
  const px = new Float32Array(SIZE * SIZE * 4); renderer.readRenderTargetPixels(sum, 0, 0, SIZE, SIZE, px); return px;
}
const enc = (x) => { x = Math.max(0, x); x = x < .72 ? x : .72 + (1 - Math.exp(-(x - .72) / .28)) * .28; return 255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055); };
function picture(id, fn) {
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d'), im = g.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) im.data.set(fn(((SIZE - 1 - y) * SIZE + x) * 4), (y * SIZE + x) * 4);
  g.putImageData(im, 0, 0); const p = document.createElement('pre'); p.id = id; p.textContent = c.toDataURL('image/png'); document.body.append(p);
}
const obj = gather();
picture('object', (i) => { const a = obj[i + 3] / PASSES; return a < .002 ? [0, 0, 0, 0] : [enc(obj[i] / obj[i + 3]), enc(obj[i + 1] / obj[i + 3]), enc(obj[i + 2] / obj[i + 3]), 255 * Math.min(1, a)]; });
// The shadow alone: the flower still blocks the light but is not drawn itself.
f.traverse((o) => { if (o.isMesh) { o.material.colorWrite = false; o.material.depthWrite = false; } });
fill.intensity = 0; const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshLambertMaterial({ color: '#ffffff' })); wall.position.z = -.16; wall.receiveShadow = true; scene.add(wall);
const sh = gather(), lit = Math.max(sh[0], sh[SIZE * 4 - 4]);
picture('shadow', (i) => [0, 0, 0, 255 * Math.min(1, Math.max(0, 1 - sh[i] / lit))]);
