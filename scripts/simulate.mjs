// Bot simulasi: menjalankan 10.000 run per gaya main untuk melihat sebaran ending.
// Tidak memakai UI. Jalankan: node scripts/simulate.mjs

import { EVENTS } from '../src/data.js';
import { S, newGame, sleep, checkEnding, applyEffect, pickFish, fishValue, addTemptation, buyItem } from '../src/state.js';

const RUNS = Number(process.argv[2]) || 10000;

const policies = {
  penjudi: {
    act() {
      for (let i = 0; i < 4; i++) {
        if (S.money < 10000) break;
        S.money -= 10000;
        const win = Math.random() < 0.45;
        if (win) S.money += 18000;
        addTemptation(win ? 12 : 6);
      }
    },
    event(choices) {
      const i = choices.findIndex((c) => /judi|dadu|modal|warung/i.test(c.label));
      return i >= 0 ? i : Math.floor(Math.random() * choices.length);
    },
  },
  penggiat: {
    act() {
      for (let i = 0; i < 6 && S.energy >= 10; i++) {
        S.energy -= 10;
        S.money += fishValue(pickFish());
        addTemptation(-4);
      }
      if (!S.jobToday && S.energy >= 15) {
        S.jobToday = true;
        S.energy -= 15;
        S.money += 40000;
        addTemptation(-8);
      }
      if (S.energy < 20 && S.money >= 10000) {
        S.money -= 10000;
        S.energy = Math.min(100, S.energy + 20);
      }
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
      for (let i = 0; i < 3 && S.energy >= 10; i++) {
        S.energy -= 10;
        S.money += fishValue(pickFish());
      }
      if (!S.jobToday) {
        S.jobToday = true;
        S.money += 40000;
      }
      if (Math.random() < 0.5 && S.money >= 10000) {
        S.money -= 10000;
        if (Math.random() < 0.45) S.money += 18000;
        addTemptation(6);
      }
      if (S.money >= 350000 && !S.items.motor) buyItem('motor');
    },
    event(choices) {
      return Math.floor(Math.random() * choices.length);
    },
  },
};

const tally = {};
for (const name of Object.keys(policies)) tally[name] = {};

for (const [name, pol] of Object.entries(policies)) {
  for (let run = 0; run < RUNS; run++) {
    newGame('normal');
    let end = null;
    for (let d = 0; d < 20 && !end; d++) {
      pol.act();
      for (const ev of EVENTS.filter((e) => e.day <= S.day && !S.seenEvents.includes(e.id))) {
        S.seenEvents.push(ev.id);
        if (ev.effect) applyEffect(ev.effect);
        const choices = (ev.choices ?? []).filter((c) => !c.cond || c.cond(S));
        if (choices.length) applyEffect(choices[pol.event(choices)].effect);
      }
      end = checkEnding();
      if (!end) sleep();
      end = end ?? checkEnding();
    }
    const id = (end ?? checkEnding(true)).id;
    tally[name][id] = (tally[name][id] ?? 0) + 1;
  }
}

for (const [name, dist] of Object.entries(tally)) {
  const total = Object.values(dist).reduce((a, b) => a + b, 0);
  const rows = Object.entries(dist)
    .sort((a, b) => b[1] - a[1])
    .map(([id, n]) => `${id} ${((n / total) * 100).toFixed(1)}%`)
    .join(' · ');
  console.log(`${name.padEnd(9)} ${rows}`);
}
