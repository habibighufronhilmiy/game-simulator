import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M, waterTex, canvasTex } from './textures.js';
import { npc, cat, chicken } from './npcs.js';

// Dunia 3D kampung: rumah panggung, warung, pasar, pesantren, kolam.
// Semua prosedural (primitif + CanvasTexture), tanpa aset eksternal.

// ---------- state animasi ----------
const sway = []; // { obj, phase, speed, amp, axis }
const rings = []; // penanda interaksi berdenyut
const clouds = [];
const wander = []; // ayam yang jalan-jalan
let dulVisit = null;
const windowMats = [];
const glowMats = [];
let sunLight = null;
let hemiLight = null;
let lantern = null;
let fish = null;
let fishTimer = 3;
let jumping = 0;
let jumpFrom = new THREE.Vector3();
let jumpTo = new THREE.Vector3();
let elapsed = 0;
let sceneRef = null;
let lastNight = null;
let weatherState = 'cerah';
let rain = null;
let skyDome = null;
let sunSprite = null;
let moonSprite = null;
let stars = null;
let waterSpark = null;
const birds = [];
const skyTop = new THREE.Color();
const skyBottom = new THREE.Color();

export function setWeather(w) {
  weatherState = ['cerah', 'mendung', 'hujan'].includes(w) ? w : 'cerah';
}

// ---------- util ----------
const matCache = new Map();

function std(color, opts = {}) {
  // satu material per kombinasi warna/opsi supaya mesh bisa digabung nanti
  const key = `${color}|${JSON.stringify(opts)}`;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...opts });
  matCache.set(key, m);
  return m;
}

function box(parent, w, h, d, material, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof material === 'string' ? std(material) : material);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function cyl(parent, rTop, rBot, h, material, x, y, z, seg = 10) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), typeof material === 'string' ? std(material) : material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function swayify(obj, amp = 0.04, speed = 1.2, axis = 'z') {
  sway.push({ obj, phase: Math.random() * Math.PI * 2, speed, amp, axis, base: obj.position.y });
}

// ---------- bangunan ----------

function windowPair(g, x, y, z, w = 1.1, h = 0.9) {
  box(g, w, h, 0.1, '#5d3a24', x, y, z);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.2, h - 0.2),
    new THREE.MeshStandardMaterial({ color: '#8fd0e8', emissive: '#ffd27a', emissiveIntensity: 0.15, roughness: 0.2 })
  );
  glass.position.set(x, y, z + 0.06);
  g.add(glass);
  windowMats.push(glass.material);
  box(g, w + 0.16, 0.08, 0.16, '#4a2f1c', x, y + h / 2, z);
  box(g, w + 0.16, 0.08, 0.16, '#4a2f1c', x, y - h / 2, z);
}

function house() {
  const g = new THREE.Group();
  // pondasi & kolong
  box(g, 7, 0.7, 5.4, M.stone, 0, 0.35, 0);
  for (const x of [-3, 0, 3])
    for (const z of [-2.4, 2.4]) cyl(g, 0.14, 0.14, 1.1, M.trunk, x, 0.75, z, 8);
  box(g, 7.4, 0.25, 5.8, M.wood, 0, 1.35, 0); // lantai panggung
  // badan rumah
  box(g, 6.6, 2.5, 4.6, M.wall, 0, 2.75, 0);
  box(g, 6.9, 0.2, 4.9, M.wood, 0, 4.0, 0);
  // pintu + kusen
  box(g, 1.3, 2.0, 0.12, '#5d3a24', 0, 2.5, 2.34);
  box(g, 1.5, 0.12, 0.16, '#4a2f1c', 0, 3.5, 2.36);
  cyl(g, 0.05, 0.05, 0.1, '#d8b25a', 0.45, 2.5, 2.42, 6);
  // jendela
  windowPair(g, -2.2, 2.9, 2.34);
  windowPair(g, 2.2, 2.9, 2.34);
  // atap miring
  const r1 = box(g, 4.6, 0.3, 6.2, M.roof, -1.95, 5.0, 0);
  r1.rotation.z = 0.5;
  const r2 = box(g, 4.6, 0.3, 6.2, M.roof, 1.95, 5.0, 0);
  r2.rotation.z = -0.5;
  box(g, 0.5, 0.3, 6.4, '#7e3020', 0, 5.95, 0);
  // teras & tangga
  box(g, 5.4, 0.2, 2.0, M.wood, 0, 1.5, 3.3);
  for (let i = 0; i < 4; i++) box(g, 1.9, 0.18, 0.5, M.wood, 0, 0.2 + i * 0.3, 4.1 + i * 0.42);
  // pot bunga di teras
  for (const x of [-2.2, 2.2]) {
    cyl(g, 0.22, 0.16, 0.3, '#b06a3a', x, 1.75, 3.6, 8);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 5), std('#e05b7a', { flatShading: true }));
    bloom.position.set(x, 2.0, 3.6);
    g.add(bloom);
  }
  // lampu gantung teras
  cyl(g, 0.05, 0.05, 0.3, M.dark, 0, 3.0, 3.9, 6);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: '#fff2c8', emissive: '#ffcf6a', emissiveIntensity: 0.2 }));
  bulb.position.set(0, 2.8, 3.9);
  g.add(bulb);
  glowMats.push(bulb.material);
  return g;
}

function warung() {
  const g = new THREE.Group();
  box(g, 5, 0.2, 4, M.wood, 0, 0.1, 0);
  // tiang
  for (const x of [-2.2, 2.2])
    for (const z of [-1.6, 1.6]) cyl(g, 0.1, 0.1, 2.5, M.trunk, x, 1.35, z, 7);
  // tenda
  const aw = box(g, 5.4, 0.12, 2.2, M.tarp, 0, 2.6, 1.1);
  aw.rotation.x = 0.12;
  box(g, 5.4, 0.12, 2.4, M.tarp, 0, 2.6, -1.1);
  // meja & bangku
  box(g, 4.4, 0.12, 0.7, M.wood, 0, 1.0, -1.1);
  box(g, 4.4, 0.9, 0.12, '#7a4b26', 0, 0.55, -1.44);
  for (const x of [-1.6, 0.2, 1.8]) {
    cyl(g, 0.34, 0.34, 0.08, M.wood, x, 0.62, 0.6, 10);
    cyl(g, 0.07, 0.07, 0.62, M.trunk, x, 0.3, 0.6, 6);
  }
  // rak & dagangan
  box(g, 2.2, 0.9, 0.35, '#7a4b26', 1.6, 1.6, -1.8);
  for (const x of [1.0, 1.4, 1.8, 2.2]) cyl(g, 0.09, 0.07, 0.22, '#f0e6d2', x, 1.4, -1.55, 8);
  // teko & cangkir di meja
  cyl(g, 0.16, 0.2, 0.24, '#b8b3a5', 0.9, 1.18, -1.1, 8);
  for (const x of [-0.6, -0.2]) cyl(g, 0.07, 0.06, 0.12, '#f0e6d2', x, 1.12, -1.05, 7);
  // papan nama "KOPI"
  const signTex = canvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#2f2a22';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#f2a93b';
    ctx.font = 'bold 72px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText('KOPI', s / 2, s / 2 + 24);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.9 }));
  sign.position.set(0, 2.1, 1.62);
  g.add(sign);
  // lampu warung
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshStandardMaterial({ color: '#fff2c8', emissive: '#ffcf6a', emissiveIntensity: 0.2 }));
  lamp.position.set(0, 2.35, -0.4);
  g.add(lamp);
  glowMats.push(lamp.material);
  return g;
}

function pasar() {
  const g = new THREE.Group();
  const colors = ['#e08a3c', '#3c8fa0', '#b84a4a'];
  const fruitColors = ['#e05b4a', '#f2a93b', '#7bb356', '#c94f9b'];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 4.4;
    box(g, 3.4, 0.18, 2.4, M.wood, x, 0.1, 0);
    box(g, 3.4, 0.8, 0.45, '#7a4b26', x, 0.5, -0.95);
    for (const dx of [-1.5, 1.5]) cyl(g, 0.08, 0.08, 2.1, M.trunk, x + dx, 1.05, 0.95, 7);
    const aw = box(g, 3.8, 0.1, 2.9, colors[i], x, 2.2, 0);
    aw.rotation.x = 0.12;
    // dagangan di meja
    for (let j = 0; j < 4; j++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), std(fruitColors[(i + j) % 4], { flatShading: true }));
      f.position.set(x - 1.0 + j * 0.6, 0.32, -1.0);
      g.add(f);
    }
    // keranjang
    cyl(g, 0.3, 0.24, 0.3, '#b99a62', x + 1.0, 0.27, 0.6, 8);
    // karung
    box(g, 0.5, 0.6, 0.4, '#d8cba8', x - 1.1, 0.4, 0.7);
  }
  // timbangan
  box(g, 0.5, 0.08, 0.3, M.dark, -4.4, 0.6, 1.2);
  cyl(g, 0.06, 0.06, 0.5, M.dark, -4.4, 0.35, 1.2, 6);
  return g;
}

function pesantren() {
  const g = new THREE.Group();
  box(g, 12, 4, 7, M.wall, 0, 2, 0);
  box(g, 12.8, 0.35, 7.8, '#2f5d3a', 0, 4.15, 0);
  const r1 = box(g, 7, 0.3, 8, '#356a42', -3, 5.0, 0);
  r1.rotation.z = 0.42;
  const r2 = box(g, 7, 0.3, 8, '#356a42', 3, 5.0, 0);
  r2.rotation.z = -0.42;
  box(g, 0.4, 0.3, 8.2, '#2a5233', 0, 5.65, 0);
  // pintu utama + lengkungan
  box(g, 1.8, 2.6, 0.15, '#5d3a24', 0, 1.3, 3.56);
  box(g, 2.2, 0.16, 0.2, '#4a2f1c', 0, 2.7, 3.6);
  // jendela baris
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    windowPair(g, i * 2.3, 2.4, 3.55, 1.0, 1.3);
  }
  // menara
  box(g, 1.7, 7, 1.7, M.wall, -5.2, 3.5, -1);
  box(g, 2.0, 0.3, 2.0, '#2f5d3a', -5.2, 6.2, -1);
  const kubah = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#2f5d3a'));
  kubah.position.set(-5.2, 7.3, -1);
  kubah.castShadow = true;
  g.add(kubah);
  // pagar & gerbang
  for (let x = -7; x <= 7; x += 1.4) {
    if (Math.abs(x) < 1.6) continue;
    box(g, 0.12, 1.1, 0.12, '#e8e0cc', x, 0.55, 4.6);
  }
  box(g, 2.4, 0.25, 0.3, '#e8e0cc', 0, 1.25, 4.6);
  box(g, 0.9, 1.2, 0.9, M.stone, -1.4, 0.6, 4.6);
  box(g, 0.9, 1.2, 0.9, M.stone, 1.4, 0.6, 4.6);
  return g;
}

// ---------- alam ----------

function tree(parent, x, z, scale = 1) {
  const g = new THREE.Group();
  cyl(g, 0.24 * scale, 0.4 * scale, 2.4 * scale, M.trunk, 0, 1.2 * scale, 0, 7);
  cyl(g, 0.1 * scale, 0.16 * scale, 1.2 * scale, M.trunk, 0.5 * scale, 2.2 * scale, 0.2 * scale, 6).rotation.z = -0.7;
  const crown = new THREE.Group();
  const blobs = [
    [0, 2.9, 0, 1.5],
    [0.8, 2.3, 0.3, 1.0],
    [-0.7, 2.4, -0.2, 0.95],
    [0.1, 2.2, 0.7, 0.85],
  ];
  for (const [bx, by, bz, br] of blobs) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(br * scale, 7, 5), Math.random() > 0.5 ? M.leaf : M.leaf2);
    leaf.position.set(bx * scale, by * scale, bz * scale);
    leaf.castShadow = true;
    crown.add(leaf);
  }
  g.add(crown);
  swayify(crown, 0.02, 0.8, 'z');
  g.position.set(x, 0, z);
  parent.add(g);
}

function palm(parent, x, z, scale = 1) {
  const g = new THREE.Group();
  let px = 0;
  let pz = 0;
  for (let i = 0; i < 4; i++) {
    const seg = cyl(g, 0.14 - i * 0.02, 0.17 - i * 0.02, 1.0, M.trunk, px, 0.5 + i, pz, 7);
    seg.rotation.z = 0.08 * i;
    px += 0.08 * i;
  }
  const crown = new THREE.Group();
  crown.position.set(px, 4.2, pz);
  for (let i = 0; i < 7; i++) {
    const holder = new THREE.Group();
    holder.rotation.y = (i / 7) * Math.PI * 2;
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.8, 4), i % 2 ? M.leaf : M.leaf2);
    f2.rotation.set(0, 0, Math.PI / 2.2);
    f2.position.set(0.8, 0.1, 0);
    f2.castShadow = true;
    holder.add(f2);
    crown.add(holder);
  }
  g.add(crown);
  swayify(crown, 0.03, 0.6, 'x');
  g.scale.setScalar(scale);
  g.position.set(x, 0, z);
  parent.add(g);
}

function bamboo(parent, x, z) {
  const g = new THREE.Group();
  const n = 5 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const h = 3.5 + Math.random() * 2.5;
    const stalk = cyl(g, 0.05, 0.07, h, '#6fae5a', (Math.random() - 0.5) * 1.2, h / 2, (Math.random() - 0.5) * 1.2, 5);
    stalk.rotation.z = (Math.random() - 0.5) * 0.12;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 4), M.leaf2);
    leaf.position.set(stalk.position.x, h, stalk.position.z);
    leaf.rotation.z = (Math.random() - 0.5) * 0.6;
    g.add(leaf);
  }
  swayify(g, 0.015, 1.1, 'x');
  g.position.set(x, 0, z);
  parent.add(g);
}

function rock(parent, x, z, s = 1) {
  const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 * s, 0), M.stone);
  r.position.set(x, 0.25 * s, z);
  r.rotation.set(Math.random(), Math.random(), Math.random());
  r.castShadow = true;
  r.receiveShadow = true;
  parent.add(r);
}

function riceField(parent, cx, cz) {
  const g = new THREE.Group();
  box(g, 12, 0.12, 9, '#8a6a42', 0, 0.05, 0);
  const rows = 12;
  const cols = 8;
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.55, 1.0), new THREE.MeshStandardMaterial({ color: '#5f9e46' }), rows * cols);
  const d = new THREE.Object3D();
  let i = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      d.position.set((c - cols / 2 + 0.5) * 1.3, 0.3, (r - rows / 2 + 0.5) * 0.7);
      d.rotation.y = 0.12;
      d.updateMatrix();
      im.setMatrixAt(i++, d.matrix);
    }
  im.castShadow = true;
  g.add(im);
  g.position.set(cx, 0.02, cz);
  g.rotation.y = -0.25;
  parent.add(g);
}

function flowers(parent) {
  const colors = ['#e05b7a', '#f2d43b', '#f5f0e8', '#c94f9b'];
  const dummy = new THREE.Object3D();
  colors.forEach((c) => {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 5, 4), std(c, { flatShading: true }), 50);
    for (let i = 0; i < 50; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 12 + Math.random() * 30;
      dummy.position.set(Math.cos(a) * r, 0.1, Math.sin(a) * r);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    parent.add(im);
  });
}

function fence(parent, x, z, len, ry = 0) {
  const g = new THREE.Group();
  const n = Math.floor(len / 1.2);
  for (let i = 0; i <= n; i++) box(g, 0.1, 0.9, 0.1, M.trunk, i * 1.2 - len / 2, 0.45, 0);
  box(g, len, 0.08, 0.06, M.wood, 0, 0.7, 0);
  box(g, len, 0.08, 0.06, M.wood, 0, 0.35, 0);
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  parent.add(g);
}

// ---------- kolam ----------

function pond(parent) {
  const g = new THREE.Group();
  const water = new THREE.Mesh(new THREE.CircleGeometry(6, 48), M.water);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.06;
  water.receiveShadow = true;
  g.add(water);
  // kilau air
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(40 * 3);
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = Math.sqrt(Math.random()) * 5.5;
    sparkPos[i * 3] = Math.cos(a) * rr;
    sparkPos[i * 3 + 1] = 0.1;
    sparkPos[i * 3 + 2] = Math.sin(a) * rr;
  }
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  waterSpark = new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.4 });
  g.add(new THREE.Points(sparkGeo, waterSpark));
  const bank = new THREE.Mesh(new THREE.RingGeometry(6, 6.8, 48), std('#8a6a42'));
  bank.rotation.x = -Math.PI / 2;
  bank.position.y = 0.04;
  g.add(bank);
  // batu di tepi
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    rock(g, Math.cos(a) * 6.4, Math.sin(a) * 6.4, 0.5 + Math.random() * 0.4);
  }
  // lotus
  for (let i = 0; i < 6; i++) {
    const a = i * 1.7;
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.45, 9), std('#4f8f3f'));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(Math.cos(a) * (2 + (i % 3)), 0.09, Math.sin(a) * (2 + (i % 2)));
    g.add(pad);
    if (i % 3 === 0) {
      const flower = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.18, 6), std('#f2a0c8', { flatShading: true }));
      flower.position.set(pad.position.x, 0.18, pad.position.z);
      g.add(flower);
    }
  }
  // gelombang riak
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.0, 32),
      new THREE.MeshBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.3, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(10, 0.08, 10);
    ring.userData.phase = i / 3;
    g.add(ring);
    rings.push({ obj: ring, mat: ring.material, phase: i / 3, mode: 'ripple' });
  }
  // alang-alang
  for (const [rx, rz] of [
    [5.0, 13.5],
    [14.5, 6.0],
    [4.6, 6.2],
  ]) {
    for (let i = 0; i < 6; i++) {
      const reed = cyl(g, 0.03, 0.05, 1.2 + Math.random() * 0.8, '#5f9e46', rx + (Math.random() - 0.5) * 1.2, 0.6, rz + (Math.random() - 0.5) * 1.2, 5);
      swayify(reed, 0.06, 1.4, 'x');
    }
  }
  // dermaga
  for (let i = 0; i < 5; i++) box(g, 0.9, 0.1, 0.5, M.wood, 4.4 + i * 0.85, 0.16, 10);
  for (const x of [4.6, 8.0]) cyl(g, 0.09, 0.09, 0.6, M.trunk, x, 0.0, 9.6, 6);
  // ikan lompat
  fish = new THREE.Group();
  const fb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), std('#c9d8e8', { roughness: 0.5 }));
  fb.scale.set(1.6, 0.8, 0.8);
  fish.add(fb);
  const ft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 4), std('#aebfd4'));
  ft.rotation.z = Math.PI / 2;
  ft.position.x = 0.22;
  fish.add(ft);
  fish.visible = false;
  g.add(fish);
  g.position.set(10, 0, 10);
  parent.add(g);
  // posisi riak relatif ke kolam
  rings.filter((r) => r.mode === 'ripple').forEach((r) => (r.obj.position.set(0, 0.08, 0)));
}

// ---------- langit ----------

function buildSky(scene) {
  // kubah langit bergradasi, warnanya diatur updateWorld
  skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(140, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTop: { value: new THREE.Color('#7fb2e0') }, uBottom: { value: new THREE.Color('#cfe6f5') } },
      vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uTop; uniform vec3 uBottom; varying vec3 vPos;
        void main(){
          float h = clamp(normalize(vPos).y * 1.6 + 0.25, 0.0, 1.0);
          gl_FragColor = vec4(mix(uBottom, uTop, h), 1.0);
        }`,
    })
  );
  scene.add(skyDome);

  const sunTex = canvasTex(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,246,214,1)');
    g.addColorStop(0.45, 'rgba(255,214,140,0.9)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
  sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, fog: false }));
  sunSprite.scale.set(22, 22, 1);
  scene.add(sunSprite);

  const moonTex = canvasTex(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(235,240,250,1)');
    g.addColorStop(0.5, 'rgba(210,220,240,0.75)');
    g.addColorStop(1, 'rgba(200,215,240,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
  moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false }));
  moonSprite.scale.set(12, 12, 1);
  scene.add(moonSprite);

  // bintang di langit malam
  const starGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * Math.PI * 2;
    const y = Math.random() * 0.85 + 0.15;
    const rr = Math.sqrt(1 - y * y);
    pos[i * 3] = Math.cos(a) * rr * 130;
    pos[i * 3 + 1] = y * 130;
    pos[i * 3 + 2] = Math.sin(a) * rr * 130;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.6, transparent: true, opacity: 0, depthWrite: false, fog: false })
  );
  scene.add(stars);

  // burung yang terbang berputar di siang hari
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x2a2a2a });
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const wingGeo = new THREE.BoxGeometry(0.5, 0.02, 0.12);
    const l = new THREE.Mesh(wingGeo, birdMat);
    l.position.x = -0.25;
    const r = new THREE.Mesh(wingGeo, birdMat);
    r.position.x = 0.25;
    g.add(l, r);
    g.position.set((Math.random() - 0.5) * 40, 14 + Math.random() * 6, (Math.random() - 0.5) * 40);
    scene.add(g);
    birds.push({
      g,
      wings: [l, r],
      phase: Math.random() * 6,
      speed: 0.2 + Math.random() * 0.2,
      cx: g.position.x,
      cz: g.position.z,
      r: 6 + Math.random() * 8,
    });
  }
}

// ---------- dunia ----------

export function buildWorld(scene) {
  sceneRef = scene;
  scene.background = new THREE.Color(0x9ec9e8);
  scene.fog = new THREE.Fog(0x9ec9e8, 55, 115);

  hemiLight = new THREE.HemisphereLight(0xdff0ff, 0x6b7a4f, 1.1);
  scene.add(hemiLight);
  sunLight = new THREE.DirectionalLight(0xfff2d8, 2.2);
  sunLight.position.set(30, 45, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.left = -50;
  sunLight.shadow.camera.right = 50;
  sunLight.shadow.camera.top = 50;
  sunLight.shadow.camera.bottom = -50;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // tanah
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), M.grass);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // jalan
  const road1 = new THREE.Mesh(new THREE.PlaneGeometry(120, 6), M.road);
  road1.rotation.x = -Math.PI / 2;
  road1.position.y = 0.01;
  road1.receiveShadow = true;
  scene.add(road1);
  const road2 = new THREE.Mesh(new THREE.PlaneGeometry(6, 120), M.roadZ);
  road2.rotation.x = -Math.PI / 2;
  road2.position.y = 0.012;
  road2.receiveShadow = true;
  scene.add(road2);

  // bangunan
  const rumah = house();
  rumah.position.set(-16, 0, -8);
  scene.add(rumah);

  const warungM = warung();
  warungM.position.set(13, 0, -11);
  scene.add(warungM);

  const pasarM = pasar();
  pasarM.position.set(-16, 0, 12);
  scene.add(pasarM);

  const pes = pesantren();
  pes.position.set(0, 0, -30);
  scene.add(pes);

  // kolam
  pond(scene);

  // NPC
  const ocit = npc(scene, { x: 13, z: -12.9, shirt: 0x8a5a3b, name: 'Mang Ocit', holds: 'cup' });
  swayify(ocit.rig, 0.012, 1.3, 'y');
  swayify(ocit.armR, 0.05, 1.1, 'x');
  const ustadz = npc(scene, { x: 2.4, z: -25.2, ry: 0.3, shirt: 0xf0ebe0, pants: 0x2f5d3a, name: 'Ustadz', holds: 'kitab' });
  swayify(ustadz.rig, 0.01, 1.1, 'y');
  const dul = npc(scene, { x: -2.6, z: -25.4, ry: -0.3, shirt: 0x5f9e46, kid: true, name: 'Dul', holds: 'kitab' });
  swayify(dul.rig, 0.015, 1.6, 'y');
  // Dul datang libur ke rumah mulai hari ke-12
  dulVisit = npc(scene, { x: -13.2, z: -3.6, ry: -1.2, shirt: 0x5f9e46, kid: true, name: 'Dul (libur)' });
  dulVisit.group.visible = false;
  swayify(dulVisit.rig, 0.015, 1.6, 'y');
  const iwan = npc(scene, { x: -11, z: 14, ry: Math.PI, shirt: 0x8a4a3b, name: 'Kang Iwan' });
  swayify(iwan.rig, 0.012, 1.2, 'y');
  const kucing = cat(scene, 11.4, -8.6);
  swayify(kucing.tail, 0.15, 2.2, 'z');
  for (const [cx, cz, white] of [
    [-24, 5, true],
    [-22.5, 7, false],
    [-25, 8, true],
  ]) {
    const ayam = chicken(scene, cx, cz, white);
    swayify(ayam.head, 0.25, 2.4, 'x');
    wander.push({ obj: ayam.group, cx, cz, r: 1 + Math.random() * 1.5, speed: 0.3 + Math.random() * 0.25, phase: Math.random() * 6 });
  }

  // sawah
  riceField(scene, -32, 24);

  // pohon-pohon (deterministik)
  const colliders = [
    { x: -16, z: -8, r: 4.4 },
    { x: 13, z: -11, r: 2.9 },
    { x: -16, z: 12, r: 4.8 },
    { x: 0, z: -30, r: 6.4 },
    { x: 10, z: 10, r: 6.2 },
    { x: -11, z: 14, r: 0.6 }, // Kang Iwan
  ];

  // pagar halaman rumah (ada gerbang di tengah, dan pagarnya punya collider)
  for (const [fx, fz, len, ry] of [
    [-20.5, -2.2, 5, 0],
    [-11.5, -2.2, 5, 0],
    [-11.4, -7, 8, Math.PI / 2],
  ]) {
    fence(scene, fx, fz, len, ry);
    for (let t = -len / 2; t <= len / 2; t += 1.5) {
      colliders.push({ x: fx + Math.cos(ry) * t, z: fz - Math.sin(ry) * t, r: 0.45 });
    }
  }

  // pohon kelapa khusus (bisa dipanjat)
  palm(scene, -26, -14, 1.1);
  colliders.push({ x: -26, z: -14, r: 0.9 });

  // bangku kolam
  const bench = new THREE.Group();
  box(bench, 2, 0.12, 0.5, M.wood, 0, 0.45, 0);
  box(bench, 0.12, 0.45, 0.5, M.wood, -0.9, 0.22, 0);
  box(bench, 0.12, 0.45, 0.5, M.wood, 0.9, 0.22, 0);
  bench.position.set(16.5, 0, 13);
  bench.rotation.y = -0.5;
  scene.add(bench);

  let seed = 42;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  let placed = 0;
  while (placed < 30) {
    const x = (rnd() * 2 - 1) * 38;
    const z = (rnd() * 2 - 1) * 38;
    if (Math.abs(x) < 5.5 || Math.abs(z) < 5.5) continue;
    if (colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 3.5)) continue;
    const kind = placed % 3;
    if (kind === 0) tree(scene, x, z, 0.8 + rnd() * 0.6);
    else if (kind === 1) palm(scene, x, z, 0.8 + rnd() * 0.4);
    else bamboo(scene, x, z);
    colliders.push({ x, z, r: 0.9 });
    placed++;
  }
  // hiasan tambahan
  flowers(scene);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    rock(scene, Math.cos(a) * 26 + 4, Math.sin(a) * 26 - 2, 0.6 + rnd() * 0.5);
  }

  // bukit jauh + awan
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(18 + (i % 3) * 6, 8, 6), std('#4a6b3d'));
    hill.position.set(Math.cos(a) * 62, -9, Math.sin(a) * 62);
    hill.scale.y = 0.55;
    scene.add(hill);
  }
  for (let i = 0; i < 6; i++) {
    const cg = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(2.2 + Math.random(), 7, 5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }));
      puff.position.set(j * 2.4 - 3, Math.random() * 0.8, Math.random() * 1.5);
      puff.scale.y = 0.5;
      cg.add(puff);
    }
    cg.position.set((Math.random() - 0.5) * 90, 22 + Math.random() * 6, (Math.random() - 0.5) * 70);
    scene.add(cg);
    clouds.push({ g: cg, speed: 0.4 + Math.random() * 0.5 });
  }

  // hujan (partikel titik, muncul saat cuaca hujan)
  const drops = new Float32Array(500 * 3);
  for (let i = 0; i < 500; i++) {
    drops[i * 3] = (Math.random() - 0.5) * 90;
    drops[i * 3 + 1] = Math.random() * 25;
    drops[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(drops, 3));
  rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xaecbe0, size: 0.12, transparent: true, opacity: 0.6 }));
  rain.visible = false;
  scene.add(rain);

  buildSky(scene);

  // lampu warung di malam hari
  lantern = new THREE.PointLight(0xffc46a, 0, 16, 2);
  lantern.position.set(13, 2.4, -11);
  scene.add(lantern);

  // penanda titik interaksi
  const interactables = [
    { id: 'mancing', label: 'Mancing', labelEn: 'Fishing', x: 2.8, z: 10, r: 3 },
    { id: 'warung', label: 'Warung Kopi', labelEn: 'Coffee Stall', x: 13, z: -6.5, r: 3 },
    { id: 'rumah', label: 'Rumah (Tidur)', labelEn: 'House (Sleep)', x: -16, z: -2.8, r: 3 },
    { id: 'pasar', label: 'Pasar', labelEn: 'Market', x: -16, z: 18, r: 3 },
    { id: 'warga', label: 'Ngobrol', labelEn: 'Chat', x: -11, z: 17.5, r: 2.5 },
    { id: 'sawah', label: 'Sawah', labelEn: 'Rice Field', x: -28, z: 18, r: 3 },
    { id: 'ayam', label: 'Ayam', labelEn: 'Chickens', x: -24, z: 8.5, r: 2.5 },
    { id: 'kelapa', label: 'Pohon Kelapa', labelEn: 'Coconut Tree', x: -26, z: -12, r: 2.5 },
    { id: 'bangku', label: 'Bangku Kolam', labelEn: 'Pond Bench', x: 16, z: 14, r: 2 },
    { id: 'pesantren', label: 'Pesantren', labelEn: 'Pesantren', x: 0, z: -23, r: 3 },
  ];
  for (const it of interactables) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xf2a93b, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 24), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(it.x, 0.05, it.z);
    scene.add(ring);
    rings.push({ obj: ring, mat, phase: Math.random() * 6, mode: 'ring' });
  }

  // optimasi draw call: gabung mesh statis yang materialnya sama
  optimizeScene(scene);

  return { interactables, colliders };
}

// Menggabungkan mesh statis per material supaya draw call jauh lebih sedikit.
// Yang dianimasikan (pohon, NPC, ring, ikan, awan, hujan, jendela) dilewati.
function optimizeScene(scene) {
  scene.updateMatrixWorld(true);
  const skip = new Set();
  for (const s of sway) skip.add(s.obj);
  for (const r of rings) skip.add(r.obj);
  for (const c of clouds) skip.add(c.g);
  for (const w of wander) skip.add(w.obj);
  for (const b of birds) skip.add(b.g);
  if (fish) skip.add(fish);
  if (rain) skip.add(rain);
  const keepMat = new Set([...windowMats, ...glowMats]);

  const buckets = new Map();
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (Array.isArray(o.material) || keepMat.has(o.material)) return;
    for (let p = o; p; p = p.parent) if (skip.has(p)) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
    if (!geo.attributes.uv) {
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    }
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push({ geo, mesh: o, cast: o.castShadow, recv: o.receiveShadow });
  });

  for (const [material, list] of buckets) {
    if (list.length < 2) continue;
    const merged = mergeGeometries(list.map((l) => l.geo), false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = list.some((l) => l.cast);
    mesh.receiveShadow = list.some((l) => l.recv);
    scene.add(mesh);
    for (const l of list) l.mesh.removeFromParent();
  }
}

// ---------- animasi & waktu ----------

const SKY_KEYS = [
  [0, '#0d1726'],
  [300, '#0d1726'],
  [360, '#f2a06b'],
  [480, '#9ec9e8'],
  [960, '#9ec9e8'],
  [1080, '#ef8f5a'],
  [1200, '#0d1726'],
  [1440, '#0d1726'],
];

const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
const skyTmp = new THREE.Color();

function skyColor(min) {
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    const [t0, c0] = SKY_KEYS[i];
    const [t1, c1] = SKY_KEYS[i + 1];
    if (min >= t0 && min <= t1) {
      const k = (min - t0) / (t1 - t0 || 1);
      return skyTmp.set(c0).lerp(tmpB.set(c1), k);
    }
  }
  return skyTmp.set('#9ec9e8');
}

// Dul muncul di halaman rumah saat libur (hari 12+).
export function setDulVisit(show) {
  if (dulVisit) dulVisit.group.visible = show;
}

export function updateWorld(dt, minutes = 720) {
  elapsed += dt;

  // waktu & cahaya
  const ang = ((minutes - 360) / 1440) * Math.PI * 2;
  const elev = Math.sin(ang);
  sunLight.position.set(Math.cos(ang) * 55, Math.max(elev, -0.25) * 55, 20);
  sunLight.intensity =
    (Math.max(0, elev) * 2.2 + 0.12) * (weatherState === 'hujan' ? 0.6 : weatherState === 'mendung' ? 0.85 : 1);
  sunLight.color.copy(tmpA.set('#ffd9a0')).lerp(tmpB.set('#ff8a4a'), Math.max(0, 1 - Math.max(0, elev) * 2.5));
  hemiLight.intensity = 0.3 + Math.max(0, elev) * 0.9;
  const night = elev < 0.08;
  const sky = skyColor(minutes);
  if (weatherState === 'hujan') sky.lerp(tmpB.set('#7f8a96'), 0.45);
  else if (weatherState === 'mendung') sky.lerp(tmpB.set('#aab4bd'), 0.25);
  if (sceneRef) {
    sceneRef.background.copy(sky);
    sceneRef.fog.color.copy(sky);
  }
  if (skyDome) {
    skyTop.copy(sky).multiplyScalar(0.85);
    skyBottom.copy(sky).lerp(tmpB.set('#ffffff'), 0.3);
    skyDome.material.uniforms.uTop.value.copy(skyTop);
    skyDome.material.uniforms.uBottom.value.copy(skyBottom);
  }
  if (sunSprite) {
    const sx = Math.cos(ang) * 120;
    const sy = elev * 120;
    sunSprite.position.set(sx, sy, 40);
    sunSprite.material.opacity = Math.max(0, Math.min(1, elev * 4));
    moonSprite.position.set(-sx, -sy, 40);
    moonSprite.material.opacity = Math.max(0, Math.min(0.9, -elev * 4));
    stars.material.opacity = Math.max(0, Math.min(0.9, -elev * 3));
  }
  for (const b of birds) {
    b.phase += dt * b.speed;
    b.g.position.x = b.cx + Math.cos(b.phase) * b.r;
    b.g.position.z = b.cz + Math.sin(b.phase) * b.r;
    b.g.rotation.y = -b.phase;
    b.g.visible = !night && weatherState !== 'hujan';
    b.wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (0.3 + Math.sin(elapsed * 9 + b.phase) * 0.3)));
  }
  if (waterSpark) waterSpark.opacity = 0.2 + 0.25 * (0.5 + 0.5 * Math.sin(elapsed * 1.8));
  for (const m of windowMats) if (night !== lastNight) m.emissiveIntensity = night ? 1.0 : 0.15;
  for (const m of glowMats) if (night !== lastNight) m.emissiveIntensity = night ? 1.2 : 0.2;
  if (lantern && night !== lastNight) lantern.intensity = night ? 20 : 0;
  if (night !== lastNight) {
    for (const c of clouds) for (const puff of c.g.children) puff.material.color.set(night ? '#39404e' : '#ffffff');
  }
  lastNight = night;

  // air
  if (waterTex) {
    waterTex.offset.x += dt * 0.012;
    waterTex.offset.y += dt * 0.005;
  }

  // pepohonan
  for (const s of sway) {
    const v = Math.sin(elapsed * s.speed + s.phase) * s.amp;
    if (s.axis === 'y') s.obj.position.y = s.base + v;
    else s.obj.rotation[s.axis] = v;
  }

  // riak & penanda
  for (const r of rings) {
    if (r.mode === 'ripple') {
      const p = (elapsed * 0.18 + r.phase) % 1;
      r.obj.scale.setScalar(0.6 + p * 3.2);
      r.mat.opacity = (1 - p) * 0.3;
    } else {
      const p = 0.5 + 0.5 * Math.sin(elapsed * 2.2 + r.phase);
      r.mat.opacity = 0.45 + p * 0.45;
      r.obj.scale.setScalar(1 + p * 0.06);
    }
  }

  // awan
  for (const c of clouds) {
    c.g.position.x += c.speed * dt;
    if (c.g.position.x > 55) c.g.position.x = -55;
  }

  // ayam jalan-jalan
  for (const w of wander) {
    w.phase += dt * w.speed;
    const nx = w.cx + Math.cos(w.phase) * w.r;
    const nz = w.cz + Math.sin(w.phase * 0.8) * w.r * 0.7;
    const dx = nx - w.obj.position.x;
    const dz = nz - w.obj.position.z;
    if (Math.hypot(dx, dz) > 0.001) w.obj.rotation.y = Math.atan2(dx, dz);
    w.obj.position.set(nx, 0, nz);
  }

  // hujan
  if (rain) {
    rain.visible = weatherState === 'hujan';
    if (rain.visible) {
      const pos = rain.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 22;
        if (y < 0) y = 25;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  }

  // ikan lompat
  fishTimer -= dt;
  if (fishTimer <= 0 && !jumping) {
    fishTimer = 4 + Math.random() * 5;
    jumping = 1;
    const a = Math.random() * Math.PI * 2;
    jumpFrom.set(Math.cos(a) * 2, 0.1, Math.sin(a) * 2);
    jumpTo.set(Math.cos(a + 1.1) * 3.6, 0.1, Math.sin(a + 1.1) * 3.6);
  }
  if (jumping > 0 && fish) {
    jumping += dt / 1.1;
    if (jumping >= 1) {
      jumping = 0;
      fish.visible = false;
    } else {
      fish.visible = true;
      fish.position.lerpVectors(jumpFrom, jumpTo, jumping);
      fish.position.y = 0.1 + Math.sin(jumping * Math.PI) * 1.1;
      fish.rotation.y = Math.atan2(jumpTo.x - jumpFrom.x, jumpTo.z - jumpFrom.z) - Math.PI / 2;
    }
  }
}
