// Bot simulasi: 10.000 run per gaya main untuk melihat sebaran ending.
// Memakai fungsi asli dari state.js (keranjang ikan, harga pasar, pinjol, tidur, ending).
// Jalankan: node scripts/simulate.mjs

import { EVENTS, RANDOM_EVENTS } from '../src/data.js';
import { S, newGame, sleep, checkEnding, applyEffect, pickFish, addTemptation, buyItem, sellFish, fishStockCount } from '../src/state.js';

const RUNS = Number(process.argv[2]) || 10000;

function fishOnce() {
  if (S.energy < 10) return false;
  S.energy -= 10;
  // peluang berhasil kira-kira seperti mini-game (dipengaruhi skill & pancingan)
  const p = 0.35 + Math.min(0.25, (S.skill.fishing || 0) * 0.01) + S.pancingan * 0.08 + (S.energy > 50 ? 0.05 : 0);
  if (Math.random() < p) {
    const f = pickFish();
    S.fishStock[f.name] = (S.fishStock[f.name] || 0) + 1;
    S.collection[f.name] = (S.collection[f.name] || 0) + 1;
    S.skill.fishing = (S.skill.fishing || 0) + 1;
    addTemptation(-4);
    return true;
  }
  addTemptation(1);
  return false;
}

function sellAll() {
  if (fishStockCount()) sellFish();
}

function dice(bet) {
  if (S.money < bet) return;
  S.money -= bet;
  const win = Math.random() < 0.5;
  if (win) S.money += Math.round(bet * 1.8);
  addTemptation(win ? 12 : 6);
  S.daysSinceGamble = 0;
}

function coffee() {
  if (S.money >= 10000 && S.energy < 80) {
    S.money -= 10000;
    S.energy = Math.min(100, S.energy + 20);
    addTemptation(-2);
  }
}

function workMarket() {
  if (S.jobToday || S.energy < 15) return;
  S.jobToday = true;
  S.energy -= 15;
  S.money += 40000;
  addTemptation(-8);
}

const policies = {
  penjudi: {
    act() {
      for (let i = 0; i < 5; i++) dice(10000);
    },
    event(choices) {
      const i = choices.findIndex((c) => /judi|dadu|modal|taruhan/i.test(c.label));
      return i >= 0 ? i : Math.floor(Math.random() * choices.length);
    },
  },
  penggiat: {
    act() {
      sellAll();
      for (let i = 0; i < 6; i++) fishOnce();
      workMarket();
      coffee();
      for (let i = 0; i < 4; i++) fishOnce();
      sellAll();
      if (S.money >= 550000 && !S.items.renov) buyItem('renov');
    },
    event(choices) {
      if (Math.random() < 0.85) {
        const i = choices.findIndex((c) => /jujur|tolak|maaf|mau|bayar|simpan|minta/i.test(c.label));
        if (i >= 0) return i;
      }
      return Math.floor(Math.random() * choices.length);
    },
  },
  seimbang: {
    act() {
      sellAll();
      for (let i = 0; i < 4; i++) fishOnce();
      workMarket();
      if (Math.random() < 0.5) dice(10000);
      coffee();
      sellAll();
      if (S.money >= 350000 && !S.items.motor) buyItem('motor');
    },
    event(choices) {
      return Math.floor(Math.random() * choices.length);
    },
  },
};

const tally = {};
const stats = {};
for (const name of Object.keys(policies)) {
  tally[name] = {};
  stats[name] = { trust: 0, hope: 0, self: 0, money: 0, temp: 0, n: 0 };
}

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

for (const [name, pol] of Object.entries(policies)) {
  for (let run = 0; run < RUNS; run++) {
    newGame('normal');
    let end = null;
    const randomPool = shuffle(RANDOM_EVENTS);
    let randomUsed = 0;
    for (let d = 0; d < 20 && !end; d++) {
      pol.act();
      for (const ev of EVENTS.filter((e) => e.day <= S.day && !S.seenEvents.includes(e.id))) {
        S.seenEvents.push(ev.id);
        if (ev.effect) applyEffect(ev.effect);
        const choices = (ev.choices ?? []).filter((c) => !c.cond || c.cond(S));
        if (choices.length) applyEffect(choices[pol.event(choices)].effect);
      }
      // satu event acak per hari
      if (S.day >= 2 && randomUsed < randomPool.length) {
        const ev = randomPool[randomUsed++];
        if (!ev.cond || ev.cond(S)) {
          const choices = (ev.choices ?? []).filter((c) => !c.cond || c.cond(S));
          if (choices.length) applyEffect(choices[pol.event(choices)].effect);
        }
      }
      sellAll();
      end = checkEnding();
      if (!end) sleep();
      end = end ?? checkEnding();
    }
    const id = (end ?? checkEnding(true)).id;
    tally[name][id] = (tally[name][id] ?? 0) + 1;
    const st = stats[name];
    st.trust += S.trust;
    st.hope += S.hope;
    st.self += S.self;
    st.money += S.money;
    st.temp += S.temptation;
    st.n += 1;
  }
}

for (const [name, dist] of Object.entries(tally)) {
  const total = Object.values(dist).reduce((a, b) => a + b, 0);
  const rows = Object.entries(dist)
    .sort((a, b) => b[1] - a[1])
    .map(([id, n]) => `${id} ${((n / total) * 100).toFixed(1)}%`)
    .join(' · ');
  const st = stats[name];
  console.log(`${name.padEnd(9)} ${rows}`);
  console.log(
    `${' '.repeat(9)} rata-rata ❤️${Math.round(st.trust / st.n)} 🎓${Math.round(st.hope / st.n)} 🧠${Math.round(st.self / st.n)} 💰${Math.round(st.money / st.n)} 🎲${Math.round(st.temp / st.n)}`
  );
}
