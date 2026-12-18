import * as THREE from 'three';

// Tekstur prosedural (CanvasTexture) + material bersama untuk seluruh dunia.

export function canvasTex(size, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function speckle(ctx, s, colors, count, w = 2, h = 3) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(Math.random() * s, Math.random() * s, w, h);
  }
}

const grassTex = canvasTex(
  256,
  (ctx, s) => {
    ctx.fillStyle = '#6fae5a';
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, ['#639e4f', '#7cbb64', '#568c46', '#86c26d'], 2600, 2, 3);
  },
  30,
  30
);

const roadTex = canvasTex(
  256,
  (ctx, s) => {
    ctx.fillStyle = '#c2a06a';
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, ['#b08d58', '#cfae78', '#a5804d'], 1800, 3, 2);
    for (let i = 0; i < 50; i++) {
      ctx.fillStyle = ['#8f7450', '#d8bd8e'][i % 2];
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 1.5 + Math.random() * 3, 0, 7);
      ctx.fill();
    }
  },
  20,
  1
);
const roadTexZ = roadTex.clone();
roadTexZ.needsUpdate = true;
roadTexZ.repeat.set(1, 20);

export const waterTex = canvasTex(
  256,
  (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#3d7ec9');
    g.addColorStop(1, '#2c5f9e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const y = Math.random() * s;
      ctx.beginPath();
      for (let x = 0; x <= s; x += 16) ctx.lineTo(x, y + Math.sin((x / s) * Math.PI * 2 + i) * 4);
      ctx.stroke();
    }
  },
  3,
  3
);

const roofTex = canvasTex(
  128,
  (ctx, s) => {
    ctx.fillStyle = '#9c3f2b';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#7e3020';
    ctx.lineWidth = 2;
    for (let y = 8; y < s; y += 12)
      for (let x = 0; x < s; x += 16) {
        ctx.beginPath();
        ctx.arc(x + 8, y, 8, 0, Math.PI);
        ctx.stroke();
      }
  },
  3,
  2
);

const woodTex = canvasTex(
  128,
  (ctx, s) => {
    ctx.fillStyle = '#9b6b3f';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(90,55,25,.35)';
    for (let y = 0; y < s; y += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y + Math.random() * 3);
      ctx.bezierCurveTo(s / 3, y + 4, (s * 2) / 3, y - 4, s, y);
      ctx.stroke();
    }
  },
  2,
  2
);

const wallTex = canvasTex(
  128,
  (ctx, s) => {
    ctx.fillStyle = '#f1e4c8';
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, ['#e8d9b8', '#f7ecd6', '#e2d0aa'], 700, 2, 2);
  },
  2,
  2
);

const tarpTex = canvasTex(
  64,
  (ctx, s) => {
    ctx.fillStyle = '#f0e6d2';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#c9432f';
    for (let x = 0; x < s; x += 16) ctx.fillRect(x, 0, 8, s);
  },
  2,
  1
);

function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...opts });
}

export const M = {
  grass: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }),
  road: new THREE.MeshStandardMaterial({ map: roadTex, roughness: 1 }),
  roadZ: new THREE.MeshStandardMaterial({ map: roadTexZ, roughness: 1 }),
  water: new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.3, metalness: 0.15 }),
  roof: new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.95 }),
  wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.95 }),
  wall: new THREE.MeshStandardMaterial({ map: wallTex, roughness: 1 }),
  tarp: new THREE.MeshStandardMaterial({ map: tarpTex, roughness: 0.9, side: THREE.DoubleSide }),
  leaf: std('#3f7d3a', { flatShading: true }),
  leaf2: std('#4f9147', { flatShading: true }),
  trunk: std('#6b4a2f'),
  stone: std('#8f8c80', { flatShading: true }),
  dark: std('#2a2420'),
};
