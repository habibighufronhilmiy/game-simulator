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
} from '../src/state.js';
import { FISH, EVENTS, ENDINGS } from '../src/data.js';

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

  it('relationship dibatasi 0..100', () => {
    applyEffect({ rel: 999 });
    expect(S.relationship).toBe(100);
    applyEffect({ rel: -999 });
    expect(S.relationship).toBe(0);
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

  it('menolak save korup atau versi masa depan', () => {
    localStorage.setItem('sunda-simulator-v1', JSON.stringify({ day: 'x' }));
    expect(load()).toBe(false);
    localStorage.setItem('sunda-simulator-v1', JSON.stringify({ version: 999 }));
    expect(load()).toBe(false);
  });
});

describe('efek', () => {
  it('uang tidak menjadi minus', () => {
    S.money = 10000;
    applyEffect({ money: -100000 });
    expect(S.money).toBe(0);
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
});
