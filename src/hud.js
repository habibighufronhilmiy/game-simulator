import { S, fmtClock, fishStockCount } from './state.js';
import { fmt } from './data.js';
import { tr } from './i18n.js';

// HUD, prompt, toast, joystick sentuh, dan hotbar item.

export const moveInput = { x: 0, y: 0 };

const ICONS = { phone: '📱', rod: '🎣', cup: '☕', money: '💵', kitab: '📖', coconut: '🥥', fish: '🐟', bag: '👝' };
let selected = 'rod';
let hotbarSlots = ['phone', 'rod', 'money', 'bag'];
let hotbarEl = null;

// isi hotbar mengikuti apa yang benar-benar dimiliki/dibawa
export function availableHotbar() {
  const slots = ['phone', 'rod'];
  if ((S.bag?.coffee ?? 0) > 0) slots.push('cup');
  slots.push('money');
  if (S.items?.kitab) slots.push('kitab');
  if ((S.bag?.coconut ?? 0) > 0) slots.push('coconut');
  if (fishStockCount() > 0) slots.push('fish');
  slots.push('bag');
  return slots;
}

export function getHotbar() {
  return hotbarSlots;
}

export function getSelected() {
  return selected;
}

export function selectSlot(name) {
  if (!hotbarSlots.includes(name)) return;
  selected = name;
  S.hotbar = name;
  document.querySelectorAll('#hotbar [data-slot]').forEach((b) => b.classList.toggle('active', b.dataset.slot === name));
}

let els;
let promptEl;
let toastEl;
let compassEl;
let compassArrow;
let compassLabel;
const last = {};

export function initHUD(app, handlers = {}) {
  const hud = document.createElement('div');
  hud.id = 'hud';
  hud.innerHTML = `
    <div class="chip" id="hud-day">📅 Hari 1 ☀️ · 🕐 06:00</div>
    <div class="chip money" id="hud-money">💰 Rp 150.000</div>
    <div class="chip" id="hud-energy">⚡ <span class="energy"><i></i></span></div>
    <div class="chip" id="hud-rel">❤️ 70 · 🎓 70 · 🧠 60 · 🎲 0</div>
    <button class="chip pause" id="hud-pause" title="Jeda">⏸</button>
  `;
  app.appendChild(hud);
  els = {
    day: hud.querySelector('#hud-day'),
    money: hud.querySelector('#hud-money'),
    energy: hud.querySelector('#hud-energy .energy i'),
    rel: hud.querySelector('#hud-rel'),
  };
  hud.querySelector('#hud-pause').title = tr('Jeda', 'Pause');
  hud.querySelector('#hud-pause').addEventListener('click', () => handlers.onPause?.());

  promptEl = document.createElement('div');
  promptEl.id = 'prompt';
  app.appendChild(promptEl);

  toastEl = document.createElement('div');
  toastEl.id = 'toast';
  toastEl.setAttribute('aria-live', 'polite');
  app.appendChild(toastEl);

  compassEl = document.createElement('div');
  compassEl.id = 'compass';
  compassEl.style.display = 'none';
  compassEl.innerHTML = '<span class="arrow">➤</span><span class="label"></span>';
  app.appendChild(compassEl);
  compassArrow = compassEl.querySelector('.arrow');
  compassLabel = compassEl.querySelector('.label');

  const controls = document.createElement('div');
  controls.id = 'touch-controls';
  controls.innerHTML = `
    <div id="joystick"><div id="knob"></div></div>
    <button id="btn-interact">E</button>
    <button id="btn-phone">📱</button>`;
  app.appendChild(controls);
  setupJoystick(controls.querySelector('#joystick'), controls.querySelector('#knob'));
  controls.querySelector('#btn-interact').addEventListener('click', () => handlers.onInteract?.());
  controls.querySelector('#btn-phone').addEventListener('click', () => handlers.onPhone?.());
  if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');

  // hotbar: barang yang dipegang (isi mengikuti yang dimiliki)
  hotbarEl = document.createElement('div');
  hotbarEl.id = 'hotbar';
  app.appendChild(hotbarEl);
  renderHotbar();
}

function renderHotbar() {
  hotbarSlots = availableHotbar();
  if (!hotbarSlots.includes(selected)) selected = hotbarSlots.includes('rod') ? 'rod' : hotbarSlots[0];
  const badge = (slot) => {
    let n = 0;
    if (slot === 'cup') n = S.bag?.coffee ?? 0;
    else if (slot === 'coconut') n = S.bag?.coconut ?? 0;
    else if (slot === 'fish') n = fishStockCount();
    return n > 0 ? `<i class="badge">${n}</i>` : '';
  };
  hotbarEl.innerHTML = hotbarSlots.map(
    (slot, i) =>
      `<button data-slot="${slot}" class="${slot === selected ? 'active' : ''}" aria-label="Slot ${i + 1}">
        <b>${i + 1}</b><span>${ICONS[slot]}</span>${badge(slot)}
      </button>`
  ).join('');
  hotbarEl.querySelectorAll('[data-slot]').forEach((b) => b.addEventListener('click', () => selectSlot(b.dataset.slot)));
}

export function syncHotbar() {
  renderHotbar();
}

function setText(key, el, value) {
  if (last[key] === value) return;
  last[key] = value;
  el.textContent = value;
}

export function updateHUD() {
  const cuaca = { cerah: '☀️', mendung: '☁️', hujan: '🌧️' }[S.weather] ?? '';
  setText('day', els.day, `📅 ${tr('Hari', 'Day')} ${S.day} ${cuaca} · 🕐 ${fmtClock()}`);
  setText('money', els.money, `💰 Rp ${fmt(S.money)}`);
  setText('rel', els.rel, `❤️ ${Math.round(S.trust)} · 🎓 ${Math.round(S.hope)} · 🧠 ${Math.round(S.self)} · 🎲 ${Math.round(S.temptation)}`);
  const danger = S.temptation >= 70;
  if (last.tempDanger !== danger) {
    last.tempDanger = danger;
    els.rel.classList.toggle('danger', danger);
  }
  const energy = `${Math.max(0, Math.min(100, Math.round(S.energy)))}%`;
  if (last.energy !== energy) {
    last.energy = energy;
    els.energy.style.width = energy;
  }
  // hotbar berubah kalau item yang dimiliki berubah
  const sig = `${availableHotbar().join(',')}|${S.bag?.coffee ?? 0}|${S.bag?.coconut ?? 0}|${fishStockCount()}`;
  if (last.hotbarSig !== sig) {
    last.hotbarSig = sig;
    renderHotbar();
  }
}

export function setPrompt(text) {
  promptEl.textContent = text || '';
  promptEl.style.display = text ? 'block' : 'none';
}

// Kompas tujuan harian: panah menunjuk arah target relatif ke pandangan.
export function updateCompass(angleRad, label) {
  if (!compassEl) return;
  if (!label) {
    if (compassEl.style.display !== 'none') compassEl.style.display = 'none';
    return;
  }
  if (compassEl.style.display === 'none') compassEl.style.display = 'flex';
  if (last.compassLabel !== label) {
    last.compassLabel = label;
    compassLabel.textContent = label;
  }
  compassArrow.style.transform = `rotate(${angleRad}rad)`;
}

export function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

export function floatText(text, color = '#8fd06a') {
  const el = document.createElement('div');
  el.className = 'float-text';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${44 + Math.random() * 12}%`;
  document.getElementById('app').appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

let hintEl = null;

export function setHint(text) {
  const next = text || '';
  if (!hintEl) {
    hintEl = document.createElement('div');
    hintEl.id = 'hint';
    document.getElementById('app').appendChild(hintEl);
  }
  if (hintEl.textContent === next) return;
  hintEl.textContent = next;
  hintEl.style.display = next ? 'block' : 'none';
}

function setupJoystick(base, knob) {
  let active = null;
  const R = 36;
  const move = (e) => {
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const p = e.touches ? e.touches[0] : e;
    let dx = p.clientX - cx;
    let dy = p.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > R) {
      dx = (dx / len) * R;
      dy = (dy / len) * R;
    }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    moveInput.x = dx / R;
    moveInput.y = dy / R;
  };
  const end = () => {
    active = null;
    knob.style.transform = 'translate(-50%, -50%)';
    moveInput.x = 0;
    moveInput.y = 0;
  };
  base.addEventListener('pointerdown', (e) => {
    active = e.pointerId;
    base.setPointerCapture(e.pointerId);
    move(e);
  });
  base.addEventListener('pointermove', (e) => {
    if (active === e.pointerId) move(e);
  });
  base.addEventListener('pointerup', end);
  base.addEventListener('pointercancel', end);
}
