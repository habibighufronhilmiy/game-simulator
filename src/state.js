import { ENDINGS, FISH, SHOP } from './data.js';

const SAVE_KEY = 'sunda-simulator-v1';
const BACKUP_KEY = 'sunda-simulator-v1-backup';
const SAVE_VERSION = 1;
export const MAX_DAY = 14;

// true kalau localStorage diblokir / penuh (pemain diberi tahu di main.js)
export let storageError = false;

export const S = createInitial();

function createInitial() {
  return {
    version: SAVE_VERSION,
    day: 1,
    clock: 6 * 60, // menit sejak 00:00
    money: 150000,
    energy: 100,
    relationship: 70,
    debt: 0,
    debtDueDay: 0,
    pancingan: 0,
    items: { motor: false, mobil: false, renov: false },
    player: { x: 0, z: 16, yaw: 0 },
    hotbar: 'rod',
    jobToday: false,
    collection: {},
    skill: { fishing: 0 },
    flags: {},
    seenEvents: [],
    log: ['Hari 1: Bapak Ujang bangun. Kolam menunggu. Nasib juga.'],
  };
}

export function newGame() {
  Object.assign(S, createInitial());
  save();
}

export function hasSave() {
  try {
    return !!localStorage.getItem(SAVE_KEY);
  } catch {
    return false;
  }
}

export function save() {
  try {
    const prev = localStorage.getItem(SAVE_KEY);
    if (prev) localStorage.setItem(BACKUP_KEY, prev);
    localStorage.setItem(SAVE_KEY, JSON.stringify(S));
  } catch {
    // storage bisa penuh / diblokir; pemain diberi tahu sekali lewat main.js
    storageError = true;
  }
}

function readSave(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    if (data.version !== undefined && (!Number.isFinite(data.version) || data.version > SAVE_VERSION)) return null;
    if (data.day !== undefined && (!Number.isFinite(data.day) || data.day < 1)) return null;
    for (const k of ['money', 'energy', 'relationship', 'debt', 'pancingan', 'clock']) {
      if (data[k] !== undefined && !Number.isFinite(data[k])) return null;
    }
    if (data.seenEvents !== undefined && !Array.isArray(data.seenEvents)) return null;
    if (data.log !== undefined && !Array.isArray(data.log)) return null;
    if (data.items !== undefined && (typeof data.items !== 'object' || data.items === null)) return null;
    if (data.player !== undefined && (typeof data.player !== 'object' || data.player === null)) return null;
    return data;
  } catch {
    return null;
  }
}

export function load() {
  // coba save utama, lalu cadangan (kalau file utama korup)
  for (const key of [SAVE_KEY, BACKUP_KEY]) {
    const data = readSave(key);
    if (!data) continue;
    Object.assign(S, createInitial(), data);
    return true;
  }
  return false;
}

export function fmtClock() {
  const h = Math.floor(S.clock / 60) % 24;
  const m = Math.floor(S.clock % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function log(msg) {
  S.log.push(`Hari ${S.day}: ${msg}`);
  if (S.log.length > 60) S.log.shift();
}

export function advanceTime(minutes) {
  S.clock = Math.min(S.clock + minutes, 23 * 60 + 59);
}

export function sleep() {
  // proses harian sebelum hari berganti
  if (S.debt > 0 && S.day >= S.debtDueDay) {
    // penagih otomatis mengambil uang
    const take = Math.min(S.money, S.debt);
    S.money -= take;
    S.debt -= take;
    if (S.debt > 0) {
      S.relationship -= 8;
      log(`Penagih datang. Sisa utang Rp ${S.debt}.`);
    } else {
      log('Utang lunas diambil penagih.');
    }
  }
  if (S.debt > 0) S.debt = Math.round(S.debt * 1.1);

  S.day += 1;
  S.clock = 6 * 60;
  S.energy = 100;
  S.jobToday = false;
  save();
}

export function spend(amount) {
  if (S.money < amount) return false;
  S.money -= amount;
  return true;
}

export function earn(amount) {
  S.money += amount;
}

export function addRel(delta) {
  S.relationship = Math.max(0, Math.min(100, S.relationship + delta));
}

export function applyEffect(effect = {}) {
  // uang tidak boleh minus: sisa biaya yang tak tertutup dianggap hangus
  if (effect.money) S.money = Math.max(0, S.money + effect.money);
  if (effect.rel) addRel(effect.rel);
  if (effect.energy) S.energy = Math.max(0, Math.min(100, S.energy + effect.energy));
  if (effect.debt) {
    S.debt += effect.debt;
    S.debtDueDay = S.day + 5;
  }
  if (effect.payDebt) {
    const pay = Math.min(S.money, S.debt);
    S.money -= pay;
    S.debt -= pay;
  }
  if (effect.flag) S.flags[effect.flag] = true;
  if (effect.item) S.items[effect.item] = true;
  if (effect.log) log(effect.log);
}

export function fishCurrentTier() {
  return SHOP.pancingan[S.pancingan] ?? SHOP.pancingan[0];
}

export function pickFish() {
  const total = FISH.reduce((a, f) => a + f.weight, 0);
  let roll = Math.random() * total;
  for (const f of FISH) {
    roll -= f.weight;
    if (roll <= 0) return f;
  }
  return FISH[0];
}

export function fishValue(fish) {
  return Math.round((fish.base * fishCurrentTier().mult) / 500) * 500;
}

export function buyPancingan(index) {
  const item = SHOP.pancingan[index];
  if (!item || index <= S.pancingan) return 'sudah';
  if (!spend(item.price)) return 'miskin';
  S.pancingan = index;
  log(`Beli ${item.name}.`);
  return 'ok';
}

export function buyItem(id) {
  const item = SHOP.barang.find((b) => b.id === id);
  if (!item) return 'tidak ada';
  if (S.items[id]) return 'sudah';
  if (!spend(item.price)) return 'miskin';
  S.items[id] = true;
  log(`Beli ${item.name}.`);
  return 'ok';
}

export function borrow(amount) {
  S.debt += Math.round(amount * 1.2);
  S.money += amount;
  S.debtDueDay = S.day + 5;
  log(`Pinjam Rp ${amount} dari pinjol. Utang Rp ${S.debt}.`);
}

export function payDebt(amount) {
  const pay = Math.min(amount, S.money, S.debt);
  S.money -= pay;
  S.debt -= pay;
  if (pay > 0) log(`Bayar utang Rp ${pay}.`);
}

export function speedMult() {
  if (S.items.mobil) return 1.8;
  if (S.items.motor) return 1.5;
  return 1;
}

// ---------- meta (lintas permainan) ----------

const META_KEY = 'sunda-meta-v1';

export function metaEndings() {
  try {
    return JSON.parse(localStorage.getItem(META_KEY)) || [];
  } catch {
    return [];
  }
}

export function recordEnding(id) {
  const list = metaEndings();
  if (list.includes(id)) return;
  list.push(id);
  try {
    localStorage.setItem(META_KEY, JSON.stringify(list));
  } catch {
    /* storage diblokir */
  }
}

// Mengembalikan ending jika game harus berakhir, atau null.
export function checkEnding(forceDay = false) {
  const hancurEnding = ENDINGS.find((e) => e.id === 'hancur');
  if (hancurEnding.cond(S)) return hancurEnding;
  if (forceDay || S.day > MAX_DAY) return ENDINGS.find((e) => e.cond(S)) ?? ENDINGS[ENDINGS.length - 1];
  return null;
}
