import { beforeEach, describe, expect, it } from 'vitest';
import { tr, setLang, getLang } from '../src/i18n.js';
import { EVENTS, ENDINGS, SHOP, FISH, RANDOM_EVENTS, chatMessages } from '../src/data.js';
import { S } from '../src/state.js';

beforeEach(() => setLang('id'));

describe('i18n', () => {
  it('tr memilih bahasa aktif dan fallback ke Indonesia', () => {
    expect(tr('halo', 'hello')).toBe('halo');
    setLang('en');
    expect(getLang()).toBe('en');
    expect(tr('halo', 'hello')).toBe('hello');
    expect(tr('tanpa terjemahan')).toBe('tanpa terjemahan');
  });

  it('semua teks cerita punya versi Inggris', () => {
    for (const e of EVENTS) {
      for (const l of e.lines ?? []) expect(l.en, `${e.id} line`).toBeTruthy();
      for (const c of e.choices ?? []) {
        expect(c.labelEn, `${e.id} choice`).toBeTruthy();
        for (const l of c.after ?? []) expect(l.en, `${e.id} after`).toBeTruthy();
      }
    }
    for (const e of ENDINGS) {
      expect(e.titleEn, `${e.id} title`).toBeTruthy();
      expect(e.textEn, `${e.id} text`).toBeTruthy();
    }
    for (const it of [...SHOP.barang, ...SHOP.pancingan]) {
      expect(it.nameEn).toBeTruthy();
      expect(it.descEn).toBeTruthy();
    }
    for (const f of FISH) expect(f.nameEn).toBeTruthy();
    for (const m of chatMessages(S)) expect(m.textEn).toBeTruthy();
    for (const e of RANDOM_EVENTS) {
      for (const l of e.lines ?? []) expect(l.en, `${e.id} line`).toBeTruthy();
      for (const c of e.choices ?? []) expect(c.labelEn, `${e.id} choice`).toBeTruthy();
    }
    const ids = [...EVENTS, ...RANDOM_EVENTS].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
