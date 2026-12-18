import * as THREE from 'three';
import { Player } from './player.js';

// NPC dan hewan kecil di kampung.

function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...opts });
}

function nameTag(text) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(20,15,10,.72)';
  ctx.beginPath();
  ctx.roundRect(16, 10, 224, 44, 14);
  ctx.fill();
  ctx.font = 'bold 26px Segoe UI';
  ctx.fillStyle = '#f5ead8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(2.6, 0.65, 1);
  return sp;
}

// Orang memakai pembangun karakter yang sama dengan pemain (Player).
export function npc(scene, { x, z, ry = 0, shirt = 0x3f6fa8, pants = 0x37404d, kid = false, name = '', holds = null }) {
  const p = new Player(scene, { shirt, pants, kid });
  p.group.position.set(x, 0, z);
  p.group.rotation.y = ry;
  if (name) {
    const tag = nameTag(name);
    tag.position.y = 2.35;
    if (kid) tag.scale.multiplyScalar(1 / 0.72);
    p.group.add(tag);
  }
  if (holds) holdItem(p, holds);
  return p;
}

// Barang kecil di tangan kanan NPC.
function holdItem(p, kind) {
  const g = new THREE.Group();
  if (kind === 'cup') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.07, 8), std('#f0e6d2'));
    g.add(cup);
  } else if (kind === 'kitab') {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.03), std('#7a4b26'));
    book.rotation.z = 0.3;
    g.add(book);
  }
  g.position.set(0, -0.55, 0.03);
  p.armR.add(g);
}

export function cat(parent, x, z) {
  const g = new THREE.Group();
  const orange = std('#d8863c');
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.28, 4, 8), orange);
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.22;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), orange);
  head.position.set(-0.28, 0.3, 0);
  g.add(head);
  for (const dz of [-0.08, 0.08]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 4), orange);
    ear.position.set(-0.28, 0.42, dz);
    g.add(ear);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.4, 5), orange);
  tail.position.set(0.32, 0.3, 0);
  tail.rotation.z = -0.8;
  g.add(tail);
  g.position.set(x, 0, z);
  g.rotation.y = 0.6;
  parent.add(g);
  return { group: g, tail };
}

export function chicken(parent, x, z, white = true) {
  const g = new THREE.Group();
  const col = white ? '#f0e8dc' : '#c9803a';
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), std(col));
  body.scale.set(1.2, 1, 0.9);
  body.position.y = 0.22;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), std(col));
  head.position.set(-0.16, 0.36, 0);
  g.add(head);
  const comb = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 4), std('#c9432f'));
  comb.position.set(-0.16, 0.45, 0);
  g.add(comb);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 4), std('#e0a83c'));
  beak.rotation.z = Math.PI / 2;
  beak.position.set(-0.27, 0.35, 0);
  g.add(beak);
  for (const dz of [-0.06, 0.06]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 4), std('#e0a83c'));
    leg.position.set(0, 0.06, dz);
    g.add(leg);
  }
  g.position.set(x, 0, z);
  g.rotation.y = Math.random() * Math.PI * 2;
  parent.add(g);
  return { group: g, head };
}
