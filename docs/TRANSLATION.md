# Catatan Terjemahan (EN)

Mode Inggris sudah lengkap secara mekanis: ada tes yang gagal kalau satu baris
cerita tidak punya terjemahan (`tests/i18n.test.js`). Tapi kualitasnya perlu
penutur asli.

## Gaya yang dipakai

- **Nama & istilah budaya dipertahankan**: peci, pesantren, warung, ustadz,
  pinjol, Teteh, Aa, Dul.
- **Partikel Sunda** (euy, atuh, mah) dibiarkan sesekali agar rasa lokal tetap
  ada, tidak diterjemahkan kata per kata.
- **Terjemahkan leluconnya, bukan katanya.** Kalau sebuah lelucon tidak bisa
  hidup di bahasa Inggris, ganti dengan lelucon yang setara, jangan diterjemahkan
  literal.
- Angka Rupiah tetap "Rp" dan format titik ribuan.

## Yang perlu ditinjau penutur asli

1. Lelucon di event `e_istri_call`, `e_ocit_ajak`, `e_dul_pulang`, dan
   `r_taruhan_bola` (humor Sunda yang mungkin hilang).
2. Nada Teteh: di Indonesia ia tegas tapi sayang; di Inggris jangan jadi dingin.
3. Kalimat Dul: ia anak pesantren, sopan, sedikit polos.
4. "Pinjol", "bandar", "kapok" apakah perlu penjelasan singkat di teks.

## Cara meninjau

```powershell
npm run dev
```

Ganti bahasa di menu jeda (Esc) atau di layar awal (tombol 🌐), mainkan satu run,
catat baris yang aneh, lalu perbaiki field `en` / `labelEn` di
`src/data.js` atau `src/random-events.js`.

## Status

- [x] Struktur i18n (ID/EN)
- [x] Semua baris cerita punya terjemahan
- [ ] Ditinjau penutur asli (butuh manusia)
