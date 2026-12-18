import { ENDINGS, FISH, SHOP } from './data.js';

export const SAVE_KEY = 'sunda-simulator-v1';
const BACKUP_KEY = 'sunda-simulator-v1-backup';
const SAVE_VERSION = 1;
export const LOAN_CAP = 300000;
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
    trust: 70, // kepercayaan Teteh
    hope: 70, // harapan Dul
    self: 60, // kendali diri Bapak
    temptation: 0, // godaan judi 0..100
    daysSinceGamble: 0,
    difficulty: 'normal',
    today: { casts: 0, phone: false, talk: false, coffee: false, harvest: false, feed: false, pet: false, coconut: false, rest: 0, read: false },
    bag: { coffee: 0, coconut: 0 },
    goals: [],
    debt: 0,
    debtDueDay: 0,
    weather: 'cerah',
    fishStock: {},
    bonds: { ocit: 0, iwan: 0, asep: 0, ustadz: 0, boss: 0 },
    randomSeen: [],
    randomDay: 0,
    ojekToday: false,
    warungToday: false,
    callToday: false,
    pancingan: 0,
    items: { motor: false, mobil: false, renov: false, kitab: false },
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

export const DIFFICULTIES = ['santai', 'normal', 'ganas'];

export function startMoney(difficulty) {
  if (difficulty === 'santai') return 250000;
  if (difficulty === 'ganas') return 100000;
  return 150000;
}

export function newGame(difficulty = 'normal') {
  Object.assign(S, createInitial());
  S.difficulty = DIFFICULTIES.includes(difficulty) ? difficulty : 'normal';
  S.money = startMoney(S.difficulty);
  rollGoals();
  save();
}

// ---------- tujuan harian ----------

export const GOAL_POOL = [
  { id: 'fish2', text: 'Mancing 2 ikan', textEn: 'Catch 2 fish', x: 2.8, z: 10, reward: 12000 },
  { id: 'work', text: 'Kerja di pasar', textEn: 'Work at the market', x: -16, z: 18, reward: 15000 },
  { id: 'phone', text: 'Buka HP', textEn: 'Open your phone', reward: 2000 },
  { id: 'talk', text: 'Ngobrol sama warga', textEn: 'Talk to a villager', x: -11, z: 17.5, reward: 5000 },
  { id: 'coffee', text: 'Nyetel kopi di warung', textEn: 'Get coffee at the stall', x: 13, z: -6.5, reward: 5000 },
  { id: 'sleep22', text: 'Tidur sebelum jam 22:00', textEn: 'Sleep before 22:00', x: -16, z: -2.8, reward: 8000 },
];

export function rollGoals() {
  // acak tiga tujuan berbeda (tanpa duplikat)
  const idx = GOAL_POOL.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  S.goals = idx.slice(0, 3).map((i) => ({ ...GOAL_POOL[i], done: false }));
}

export function goalDone(id) {
  const g = S.goals.find((g) => g.id === id);
  if (!g || g.done) return false;
  if (id === 'fish2') return S.today.casts >= 2;
  if (id === 'work') return S.jobToday;
  if (id === 'phone') return S.today.phone;
  if (id === 'talk') return S.today.talk;
  if (id === 'coffee') return S.today.coffee;
  return false;
}

export function completeGoal(id) {
  const g = S.goals.find((g) => g.id === id);
  if (!g || g.done) return null;
  g.done = true;
  S.money += g.reward ?? 10000;
  return g;
}

// ---------- kesulitan ----------

export function costMult() {
  return S.difficulty === 'santai' ? 0.7 : S.difficulty === 'ganas' ? 1.5 : 1;
}

export function temptMult() {
  return S.difficulty === 'santai' ? 0.7 : S.difficulty === 'ganas' ? 1.4 : 1;
}

export function hasSave() {
  try {
    return !!(localStorage.getItem(SAVE_KEY) || localStorage.getItem(BACKUP_KEY));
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

// Hapus save utama DAN cadangan (dipakai saat game tamat).
export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(BACKUP_KEY);
  } catch {
    /* storage diblokir */
  }
}

const num = (v, def, min, max) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// Bersihkan save dari data korup / versi lama: isi default dan batasi nilai.
// Dipakai saat load DAN saat impor save.
export function normalizeSave(raw) {
  if (!obj(raw)) return null;
  const base = createInitial();
  const items = obj(raw.items) ?? {};
  const player = obj(raw.player) ?? {};
  const skill = obj(raw.skill) ?? {};
  const out = {
    ...base,
    version: SAVE_VERSION,
    day: Math.round(num(raw.day, base.day, 1, 999)),
    clock: num(raw.clock, base.clock, 0, 1439),
    money: num(raw.money, base.money, 0, 1e9),
    energy: num(raw.energy, base.energy, 0, 100),
    // migrasi save lama: satu meter relationship dibagi ke trust & hope
    trust: num(raw.trust ?? raw.relationship, base.trust, 0, 100),
    hope: num(raw.hope ?? raw.relationship, base.hope, 0, 100),
    self: num(raw.self, base.self, 0, 100),
    temptation: num(raw.temptation, 0, 0, 100),
    daysSinceGamble: Math.round(num(raw.daysSinceGamble, 0, 0, 999)),
    difficulty: DIFFICULTIES.includes(raw.difficulty) ? raw.difficulty : 'normal',
    today: (() => {
      const t = obj(raw.today) ?? {};
      return {
        casts: Math.max(0, Math.round(num(t.casts, 0, 0, 999))),
        phone: !!t.phone,
        talk: !!t.talk,
        coffee: !!t.coffee,
        harvest: !!t.harvest,
        feed: !!t.feed,
        pet: !!t.pet,
        coconut: !!t.coconut,
        rest: Math.max(0, Math.round(num(t.rest, 0, 0, 9))),
        read: !!t.read,
      };
    })(),
    bag: (() => {
      const b = obj(raw.bag) ?? {};
      return { coffee: Math.round(num(b.coffee, 0, 0, 99)), coconut: Math.round(num(b.coconut, 0, 0, 99)) };
    })(),
    goals: Array.isArray(raw.goals)
      ? raw.goals
          .map((g) => obj(g))
          .filter((g) => g && GOAL_POOL.some((p) => p.id === g.id))
          .map((g) => ({ ...GOAL_POOL.find((p) => p.id === g.id), done: !!g.done }))
      : [],
    debt: num(raw.debt, 0, 0, 1e9),
    debtDueDay: Math.round(num(raw.debtDueDay, 0, 0, 999)),
    weather: ['cerah', 'mendung', 'hujan'].includes(raw.weather) ? raw.weather : 'cerah',
    fishStock: (() => {
      const out = {};
      const st = obj(raw.fishStock) ?? {};
      for (const [k, v] of Object.entries(st)) if (Number.isFinite(v) && v > 0) out[k] = Math.round(v);
      return out;
    })(),
    bonds: (() => {
      const b = obj(raw.bonds) ?? {};
      const out = {};
      for (const k of ['ocit', 'iwan', 'asep', 'ustadz', 'boss']) out[k] = Math.round(num(b[k], 0, 0, 999));
      return out;
    })(),
    randomSeen: Array.isArray(raw.randomSeen) ? raw.randomSeen.filter((x) => typeof x === 'string') : [],
    randomDay: Math.round(num(raw.randomDay, 0, 0, 999)),
    ojekToday: !!raw.ojekToday,
    warungToday: !!raw.warungToday,
    callToday: !!raw.callToday,
    pancingan: Math.round(num(raw.pancingan, 0, 0, SHOP.pancingan.length - 1)),
    items: { motor: !!items.motor, mobil: !!items.mobil, renov: !!items.renov, kitab: !!items.kitab },
    player: {
      x: num(player.x, 0, -55, 55),
      z: num(player.z, 16, -55, 55),
      yaw: num(player.yaw, 0, -Math.PI * 4, Math.PI * 4),
    },
    hotbar: ['phone', 'rod', 'cup', 'money'].includes(raw.hotbar) ? raw.hotbar : 'rod',
    jobToday: !!raw.jobToday,
    collection: {},
    skill: { fishing: Math.round(num(skill.fishing, 0, 0, 100000)) },
    flags: {},
    seenEvents: Array.isArray(raw.seenEvents) ? raw.seenEvents.filter((x) => typeof x === 'string') : [],
    log: Array.isArray(raw.log) ? raw.log.filter((x) => typeof x === 'string').slice(-60) : base.log,
  };
  const col = obj(raw.collection) ?? {};
  for (const [k, v] of Object.entries(col)) {
    if (Number.isFinite(v)) out.collection[k] = Math.max(0, Math.round(v));
  }
  const flags = obj(raw.flags) ?? {};
  for (const [k, v] of Object.entries(flags)) {
    if (typeof v === 'boolean') out.flags[k] = v;
  }
  return out;
}

function readSave(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return normalizeSave(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function load() {
  // coba save utama, lalu cadangan (kalau file utama korup)
  for (const key of [SAVE_KEY, BACKUP_KEY]) {
    const data = readSave(key);
    if (!data) continue;
    Object.assign(S, data);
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
  const before = { money: S.money, trust: S.trust, hope: S.hope, self: S.self, temptation: S.temptation };

  // penagih: hanya saat jatuh tempo
  if (S.debt > 0 && S.day >= S.debtDueDay) {
    const take = Math.min(S.money, S.debt);
    S.money -= take;
    S.debt -= take;
    if (S.debt > 0) {
      addTrust(-8);
      log(`Penagih datang. Sisa utang Rp ${S.debt}.`);
    } else {
      log('Utang lunas diambil penagih.');
    }
  }
  if (S.debt > 0) S.debt = Math.round(S.debt * 1.1);

  // biaya hidup harian: makan, listrik, dan kitab Dul tiap 3 hari
  const mult = costMult();
  const defs = [
    { id: 'makan', amount: Math.round(15000 * mult) },
    { id: 'listrik', amount: Math.round(5000 * mult) },
  ];
  if ((S.day + 1) % 3 === 0) defs.push({ id: 'kitab', amount: Math.round(20000 * mult) });
  let totalCost = 0;
  const costs = defs.map((c) => {
    const paid = Math.min(S.money, c.amount);
    S.money -= paid;
    totalCost += paid;
    if (paid < c.amount) addTrust(-3); // uang dapur kurang
    return { ...c, paid };
  });

  // begadang: energi besok berkurang
  const latePenalty = S.clock >= 23 * 60 ? 45 : S.clock >= 22 * 60 ? 25 : 0;
  if (latePenalty) log(`Begadang. Energi besok -${latePenalty}.`);

  // cek tujuan harian yang tersisa sebelum hari berganti
  for (const g of S.goals) {
    if (g.done) continue;
    const ok = g.id === 'sleep22' ? S.clock < 22 * 60 : goalDone(g.id);
    if (ok) {
      g.done = true;
      S.money += g.reward ?? 10000;
    }
  }
  const doneTotal = S.goals.filter((g) => g.done).length;

  addTemptation(-5);

  S.daysSinceGamble += 1;
  S.day += 1;
  S.clock = 6 * 60;
  S.energy = Math.max(20, 100 - latePenalty);
  S.jobToday = false;
  S.ojekToday = false;
  S.warungToday = false;
  S.callToday = false;
  const roll = Math.random();
  S.weather = roll < 0.55 ? 'cerah' : roll < 0.8 ? 'mendung' : 'hujan';
  S.today = { casts: 0, phone: false, talk: false, coffee: false, harvest: false, feed: false, pet: false, coconut: false, rest: 0, read: false };
  rollGoals();
  save();

  return {
    day: S.day - 1,
    nextDay: S.day,
    costs,
    totalCost,
    latePenalty,
    goalsDone: doneTotal,
    goalsTotal: S.goals.length,
    dMoney: S.money - before.money,
    dTrust: S.trust - before.trust,
    dHope: S.hope - before.hope,
    dSelf: S.self - before.self,
    dTemptation: S.temptation - before.temptation,
  };
}

export function spend(amount) {
  if (S.money < amount) return false;
  S.money -= amount;
  return true;
}

export function earn(amount) {
  S.money += amount;
}

export function addTrust(delta) {
  S.trust = Math.max(0, Math.min(100, S.trust + delta));
}

export function addHope(delta) {
  S.hope = Math.max(0, Math.min(100, S.hope + delta));
}

export function addSelf(delta) {
  S.self = Math.max(0, Math.min(100, S.self + delta));
}

export function addTemptation(delta) {
  // godaan naik lebih cepat di kesulitan tinggi, tapi turunnya tidak dihukum
  const d = delta > 0 ? delta * temptMult() : delta;
  S.temptation = Math.max(0, Math.min(100, S.temptation + d));
}

// alias lama: efek cerita memakai "rel" untuk kepercayaan Teteh
export function addRel(delta) {
  addTrust(delta);
}

export function addBond(who, amount) {
  if (!(who in S.bonds)) return;
  S.bonds[who] = Math.max(0, S.bonds[who] + amount);
}

// harga pasar ikan naik-turun tiap hari (0,7x - 1,3x; hujan sedikit lebih mahal)
export function priceMult() {
  const wave = 0.7 + 0.3 * (1 + Math.sin(S.day * 1.3));
  const rain = S.weather === 'hujan' ? 1.15 : 1;
  return wave * rain;
}

export function fishStockCount() {
  return Object.values(S.fishStock).reduce((a, b) => a + b, 0);
}

export function fishStockValue() {
  const base = Object.entries(S.fishStock).reduce((sum, [name, n]) => {
    const f = FISH.find((f) => f.name === name);
    return sum + (f ? f.base * n : 0);
  }, 0);
  return Math.round((base * fishCurrentTier().mult * priceMult()) / 500) * 500;
}

export function sellFish() {
  if (!fishStockCount()) return 0;
  const total = fishStockValue();
  S.money += total;
  S.fishStock = {};
  log(`Jual ikan Rp ${total}.`);
  return total;
}

export function applyEffect(effect = {}) {
  // uang tidak boleh minus: sisa biaya yang tak tertutup dianggap hangus
  if (effect.money) S.money = Math.max(0, S.money + effect.money);
  if (effect.rel) addTrust(effect.rel);
  if (effect.trust) addTrust(effect.trust);
  if (effect.hope) addHope(effect.hope);
  if (effect.self) addSelf(effect.self);
  if (effect.temptation) addTemptation(effect.temptation);
  if (effect.energy) S.energy = Math.max(0, Math.min(100, S.energy + effect.energy));
  if (effect.debt) {
    const wasZero = S.debt === 0;
    S.debt = Math.max(0, S.debt + effect.debt);
    if (effect.debt > 0 && wasZero) S.debtDueDay = S.day + 5;
  }
  // bayar sebagian: tidak pernah lebih dari uang atau sisa utang
  if (effect.payPartial) {
    const pay = Math.min(effect.payPartial, S.money, S.debt);
    S.money -= pay;
    S.debt -= pay;
  }
  if (effect.payDebt) {
    const pay = Math.min(S.money, S.debt);
    S.money -= pay;
    S.debt -= pay;
  }
  if (effect.flag) S.flags[effect.flag] = true;
  if (effect.item) S.items[effect.item] = true;
  if (effect.bonds) addBond(effect.bonds, 1);
  if (effect.fish) S.fishStock[effect.fish] = (S.fishStock[effect.fish] || 0) + 1;
  if (effect.gamble) S.daysSinceGamble = 0;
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
  if (id === 'renov') addRel(10); // Teteh senang rumah dipugar
  if (id === 'mobil') addTrust(5); // gengsi kampung naik
  log(`Beli ${item.name}.`);
  return 'ok';
}

export function borrow(amount) {
  const total = Math.round(amount * 1.2);
  if (S.debt + total > LOAN_CAP) return 'cap';
  const wasZero = S.debt === 0;
  S.debt += total;
  S.money += amount;
  // tenggat hanya dibuat untuk utang baru, bukan diperpanjang tiap pinjam
  if (wasZero) S.debtDueDay = S.day + 5;
  log(`Pinjam Rp ${amount} dari pinjol. Utang Rp ${S.debt}.`);
  return 'ok';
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
const PAST_RANDOM_KEY = 'sunda-past-random-v1';

// event acak yang sudah pernah dilihat di run sebelumnya (untuk NG+)
export function pastRandomSeen() {
  try {
    return JSON.parse(localStorage.getItem(PAST_RANDOM_KEY)) || [];
  } catch {
    return [];
  }
}

export function rememberRandomSeen(id) {
  const list = pastRandomSeen();
  if (list.includes(id)) return;
  list.push(id);
  if (list.length > 300) list.shift();
  try {
    localStorage.setItem(PAST_RANDOM_KEY, JSON.stringify(list));
  } catch {
    /* storage diblokir */
  }
}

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

// Urutan prioritas akhir hari: paling sulit dulu, paling umum terakhir.
const FINAL_ORDER = ['bandar', 'utuh', 'hafiz', 'penebus', 'sultan', 'sadar', 'biasa'];

// Mengembalikan ending jika game harus berakhir, atau null.
export function checkEnding(forceDay = false) {
  const hancurEnding = ENDINGS.find((e) => e.id === 'hancur');
  if (hancurEnding.cond(S)) return hancurEnding;
  if (forceDay || S.day > MAX_DAY) {
    for (const id of FINAL_ORDER) {
      const e = ENDINGS.find((x) => x.id === id);
      if (e && e.cond(S)) return e;
    }
    return ENDINGS.find((e) => e.id === 'biasa');
  }
  return null;
}
