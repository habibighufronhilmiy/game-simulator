import { beforeEach, describe, expect, it } from 'vitest';
import {
  S,
  MAX_DAY,
  newGame,
  spend,
  borrow,
  payDebt,
  applyEffect,
  checkEnding,
  fishValue,
  sleep,
  save,
  load,
  SAVE_KEY,
  clearSave,
  hasSave,
  fishStockValue,
  fishStockCount,
  sellFish,
  rollGoals,
  GOAL_POOL,
} from '../src/state.js';
import { FISH, EVENTS, ENDINGS } from '../src/data.js';
import { availableHotbar } from '../src/hud.js';

// localStorage tiruan untuk tes di Node
class MemStorage {
  constructor() {
    this.m = new Map();
  }
  getItem(k) {
    return this.m.has(k) ? this.m.get(k) : null;
  }
  setItem(k, v) {
    this.m.set(k, String(v));
  }
  removeItem(k) {
    this.m.delete(k);
  }
}

beforeEach(() => {
  globalThis.localStorage = new MemStorage();
  newGame();
});

describe('ekonomi', () => {
  it('mulai dengan Rp 150.000 dan hari 1', () => {
    expect(S.money).toBe(150000);
    expect(S.day).toBe(1);
  });

  it('spend gagal kalau uang kurang', () => {
    expect(spend(999999)).toBe(false);
    expect(S.money).toBe(150000);
  });

  it('pinjol menambah uang tapi utang lebih besar', () => {
    borrow(100000);
    expect(S.money).toBe(250000);
    expect(S.debt).toBe(120000);
    payDebt(100000);
    expect(S.debt).toBe(20000);
    expect(S.money).toBe(150000);
  });

  it('plafon pinjaman membatasi pinjol', () => {
    expect(borrow(100000)).toBe('ok');
    expect(borrow(100000)).toBe('ok');
    expect(borrow(100000)).toBe('cap');
    expect(S.debt).toBeLessThanOrEqual(300000);
  });

  it('tenggat utang tidak diperpanjang saat pinjam lagi', () => {
    S.day = 3;
    borrow(100000);
    expect(S.debtDueDay).toBe(8);
    S.day = 7;
    borrow(100000);
    expect(S.debtDueDay).toBe(8);
  });

  it('tiga meter hubungan dibatasi 0..100', () => {
    applyEffect({ rel: 999, hope: 999, self: 999 });
    expect(S.trust).toBe(100);
    expect(S.hope).toBe(100);
    expect(S.self).toBe(100);
    applyEffect({ rel: -999, hope: -999, self: -999 });
    expect(S.trust).toBe(0);
    expect(S.hope).toBe(0);
    expect(S.self).toBe(0);
  });
});

describe('ending', () => {
  it('tidak hancur kalau utang besar tapi punya uang', () => {
    S.money = 580000;
    S.debt = 600000;
    expect(checkEnding()?.id).not.toBe('hancur');
  });

  it('hancur kalau utang bersih >= Rp 500.000', () => {
    S.money = 0;
    S.debt = 600000;
    expect(checkEnding()?.id).toBe('hancur');
  });

  it('setelah hari terakhir selalu dapat ending', () => {
    S.day = MAX_DAY + 1;
    expect(checkEnding()).toBeTruthy();
  });
});

describe('mancing', () => {
  it('pancingan lebih bagus = nilai ikan lebih tinggi', () => {
    const fish = FISH[0];
    const v0 = fishValue(fish);
    S.pancingan = 2;
    expect(fishValue(fish)).toBeGreaterThan(v0);
  });

  it('jual ikan mengikuti harga pasar dan mengosongkan keranjang', () => {
    S.fishStock = { 'Ikan Mujair': 2 };
    const v = fishStockValue();
    expect(v).toBeGreaterThan(0);
    expect(fishStockCount()).toBe(2);
    expect(sellFish()).toBe(v);
    expect(S.money).toBe(150000 + v);
    expect(fishStockCount()).toBe(0);
  });
});

describe('tidur', () => {
  it('ganti hari dan energi penuh', () => {
    S.day = 6;
    S.energy = 5;
    S.money = 0;
    sleep();
    expect(S.day).toBe(7);
    expect(S.energy).toBe(100);
  });

  it('biaya harian dipotong dan dilaporkan', () => {
    S.day = 4;
    S.money = 100000;
    S.goals = []; // isolasi dari hadiah tujuan harian
    const r = sleep();
    expect(r.totalCost).toBe(20000);
    expect(S.money).toBe(80000);
  });

  it('begadang mengurangi energi besok', () => {
    S.clock = 23 * 60;
    sleep();
    expect(S.energy).toBe(55);
  });

  it('tidur menambah hitungan hari tanpa judi', () => {
    S.daysSinceGamble = 1;
    sleep();
    expect(S.daysSinceGamble).toBe(2);
  });
});

describe('tujuan harian', () => {
  it('selalu 3 tujuan berbeda dan semua jenis bisa muncul', () => {
    const seen = new Set();
    for (let i = 0; i < 100; i++) {
      rollGoals();
      expect(S.goals.length).toBe(3);
      expect(new Set(S.goals.map((g) => g.id)).size).toBe(3);
      S.goals.forEach((g) => seen.add(g.id));
    }
    expect(seen.size).toBe(GOAL_POOL.length);
  });
});

describe('hotbar', () => {
  it('hanya berisi item yang benar-benar dimiliki/dibawa', () => {
    newGame();
    expect(availableHotbar()).toEqual(['phone', 'rod', 'money', 'bag']);
    S.bag.coffee = 2;
    S.bag.coconut = 1;
    S.items.kitab = true;
    S.fishStock = { 'Ikan Mujair': 1 };
    expect(availableHotbar()).toEqual(['phone', 'rod', 'cup', 'money', 'kitab', 'coconut', 'fish', 'bag']);
  });
});

describe('simpan/muat', () => {
  it('save lalu load mengembalikan state', () => {
    S.money = 123456;
    S.day = 4;
    save();
    S.money = 0;
    S.day = 1;
    expect(load()).toBe(true);
    expect(S.money).toBe(123456);
    expect(S.day).toBe(4);
  });

  it('menormalkan save korup dengan default, bukan error', () => {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ day: 'x', money: -500, flags: null, skill: null, collection: null, player: { x: 3 } })
    );
    expect(load()).toBe(true);
    expect(S.day).toBe(1);
    expect(S.money).toBe(0);
    expect(S.flags).toEqual({});
    expect(S.skill.fishing).toBe(0);
    expect(S.collection).toEqual({});
    expect(S.player.x).toBe(3);
    expect(S.player.yaw).toBe(0);
  });

  it('save dari versi lebih baru dinormalkan, bukan ditolak diam-diam', () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 999, day: 3 }));
    expect(load()).toBe(true);
    expect(S.day).toBe(3);
    expect(S.version).toBe(1);
  });

  it('JSON yang bukan save tetap ditolak', () => {
    localStorage.setItem(SAVE_KEY, 'bukan json');
    expect(load()).toBe(false);
  });

  it('clearSave menghapus save utama dan cadangan', () => {
    save();
    save(); // save kedua membuat cadangan
    expect(localStorage.getItem(SAVE_KEY)).toBeTruthy();
    expect(localStorage.getItem(`${SAVE_KEY}-backup`)).toBeTruthy();
    clearSave();
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
    expect(localStorage.getItem(`${SAVE_KEY}-backup`)).toBeNull();
    expect(hasSave()).toBe(false);
  });
});

describe('efek', () => {
  it('uang tidak menjadi minus', () => {
    S.money = 10000;
    applyEffect({ money: -100000 });
    expect(S.money).toBe(0);
  });

  it('bayar sebagian tidak melebihi sisa utang', () => {
    S.debt = 50000;
    S.money = 150000;
    applyEffect({ payPartial: 100000 });
    expect(S.debt).toBe(0);
    expect(S.money).toBe(100000);
  });
});

describe('konten', () => {
  it('id event unik dan semua teks event valid', () => {
    const ids = EVENTS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of EVENTS) {
      expect(e.day).toBeGreaterThanOrEqual(1);
      for (const l of e.lines ?? []) {
        expect(() => (typeof l.text === 'function' ? l.text(S) : l.text)).not.toThrow();
      }
    }
  });

  it('semua ending punya kondisi dan teks', () => {
    for (const e of ENDINGS) {
      expect(typeof e.cond).toBe('function');
      expect(() => e.text(S)).not.toThrow();
    }
  });

  it('semua efek pilihan event aman (uang/utang tidak negatif, hubungan 0..100)', () => {
    for (const e of EVENTS) {
      for (const c of e.choices ?? []) {
        newGame();
        if (c.cond && !c.cond(S)) continue;
        applyEffect(c.effect);
        expect(S.money, `${e.id}: uang`).toBeGreaterThanOrEqual(0);
        expect(S.debt, `${e.id}: utang`).toBeGreaterThanOrEqual(0);
        for (const meter of ['trust', 'hope', 'self', 'temptation']) {
          expect(S[meter], `${e.id}: ${meter}`).toBeGreaterThanOrEqual(0);
          expect(S[meter], `${e.id}: ${meter}`).toBeLessThanOrEqual(100);
        }
      }
    }
  });
});

describe('setiap ending bisa dicapai', () => {
  const cases = [
    ['hancur', () => { S.trust = 0; }],
    ['bandar', () => { S.money = 2500000; S.temptation = 80; }],
    ['utuh', () => { S.trust = 95; S.hope = 75; S.self = 70; }],
    ['hafiz', () => { S.hope = 90; }],
    ['penebus', () => { S.flags.rumahJaminanLunas = true; S.trust = 60; }],
    ['sultan', () => { S.money = 2000000; S.items.renov = true; }],
    ['sadar', () => { S.flags.sadar = true; S.trust = 70; S.self = 60; S.temptation = 0; S.daysSinceGamble = 5; }],
    ['biasa', () => { S.day = MAX_DAY + 1; }],
  ];
  it.each(cases)('ending %s', (id, setup) => {
    newGame();
    setup();
    expect(checkEnding(true)?.id).toBe(id);
  });

  it('ending paling sulit menang: utuh, bukan sadar', () => {
    newGame();
    S.flags.sadar = true;
    S.trust = 95;
    S.hope = 75;
    S.self = 70;
    S.temptation = 0;
    S.daysSinceGamble = 5;
    expect(checkEnding(true)?.id).toBe('utuh');
  });

  it('sadar terkunci kalau masih tinggi godaan atau baru berjudi', () => {
    newGame();
    S.flags.sadar = true;
    S.trust = 80;
    S.self = 70;
    S.temptation = 80;
    expect(checkEnding(true)?.id).not.toBe('sadar');
    S.temptation = 0;
    S.daysSinceGamble = 0;
    expect(checkEnding(true)?.id).not.toBe('sadar');
  });
});
