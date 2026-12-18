# Sunda Simulator

Life sim komedi Indonesia: Bapak Ujang pengangguran (mancing & judi), Teteh Rina jadi TKI, Dul mondok di pesantren. 14 hari, pilihan sendiri, 5 ending.

## Cara main

```powershell
npm install
npm run dev      # buka http://localhost:5173
```

Build produksi:

```powershell
npm run build
npm run preview
```

Jangan buka `index.html` langsung lewat file:// — game perlu dev server/preview karena memakai ES module.

## Kontrol

| Aksi | Keyboard |
| --- | --- |
| Jalan | WASD / panah |
| Lihat sekeliling | Gerakkan mouse (klik layar dulu) |
| Interaksi | E |
| Buka HP | P |
| Jeda / pengaturan | Esc |
| Lanjut dialog | Klik / Spasi |

Di HP: joystick kiri bawah untuk jalan, geser layar untuk melihat sekeliling, tombol E dan 📱 kanan bawah.

## Isi game

- Dunia 3D mini (kamera orang pertama): rumah, kolam mancing, warung kopi, pasar, pesantren.
- HP berbentuk aplikasi (beranda ikon): Chat, Toko, Judi Online, Bank (pinjol), Jurnal, Bantuan.
- Hotbar 8 slot (HP, pancing, kopi, uang, kitab, kelapa, ikan, tas); tiap item bisa dipakai lewat E.
- Aktivitas: mancing (mini-game 2 fase: timing + tarik ikan), judi dadu & slot, kopi, kerja harian di pasar, tidur.
- Tiga meter hubungan: kepercayaan Teteh, harapan Dul, kendali diri Bapak.
- Meter godaan judi: menang menaikkan lebih banyak daripada kalah; mancing/kerja menurunkannya.
- Ekonomi bertekanan: biaya harian (makan, listrik, kitab Dul), kemungkinan pinjol dengan plafon.
- Event acak bertag (keluarga, judi, utang, desa, kejutan) dipilih bertimbang tiap hari.
- Cuaca harian (cerah/mendung/hujan) memengaruhi tampilan, harga ikan, dan suasana.
- Aktivitas tambahan: jual ikan dengan harga naik-turun di pasar, ojek (butuh motor), jaga warung.
- Agensi keluarga: kirim uang kitab, kunjungi Dul, telepon Teteh.
- Ikatan dengan karakter lain (Mang Ocit, Kang Iwan, Kang Asep, Ustadz, Boss) yang membuka event khusus.
- Rekap harian setelah tidur (pemasukan, pengeluaran, perubahan meter, pesan Teteh).
- Energi dengan konsekuensi: begadang mengurangi energi besok dan memperkecil zona mancing.
- Tujuan harian (3 per hari) dengan kompas penunjuk arah dan hadiah uang.
- Kesulitan: Santai, Normal, Pinjol Ganas.
- 20+ event cerita + pilihan, tutorial hari pertama, 8 ending + epilog, koleksi ikan, skill mancing, New Game+ (skill & koleksi terbawa).
- Musik latar & ambience prosedural (WebAudio), efek suara, getar kamera, angka uang melayang.
- Menu jeda (Esc): sensitivitas, kualitas grafis, bahasa (ID/EN), volume musik & efek, teks besar, kurangi gerakan, ekspor/impor save, kembali ke menu.
- Dua bahasa: Indonesia dan Inggris (teks cerita & UI).
- Dukungan gamepad (stik kiri jalan, stik kanan lihat, A interaksi, Start jeda).
- PWA: bisa di-install di HP (manifest + service worker + ikon) dan otomatis deploy ke GitHub Pages.
- Save utama + cadangan otomatis (kalau file utama korup, cadangan dipakai).
- Autosave di localStorage tiap 10 detik dan setiap ganti hari.

## Publish ke Play Store

Lihat [`docs/PLAYSTORE.md`](docs/PLAYSTORE.md) (langkah build AAB) dan [`PRIVACY.md`](PRIVACY.md)
(kebijakan privasi yang wajib ditautkan di Play Console). Ikon aplikasi ada di
`public/icons/`, screenshot untuk listing di `docs/screenshots/`.

## Teknologi

- Three.js (render 3D) + Vite (build/dev server) + vite-plugin-pwa
- WebAudio untuk suara, localStorage untuk save
- HTML/CSS/JS murni, tanpa server dan database

## Tes

```powershell
npm test        # tes unit logika game (Vitest)
npm run simulate  # 10.000 run bot per gaya main, cetak sebaran ending
```

CI di GitHub Actions menjalankan tes + build otomatis (`.github/workflows/ci.yml`).

## Struktur

```
index.html
vite.config.js
public/icons/           ikon PWA (svg + png 192/512/maskable)
src/
  main.js     loop game, kamera FPP, interaksi, event
  world.js    dunia 3D + pencahayaan waktu + animasi
  textures.js tekstur & material prosedural
  npcs.js     NPC dan hewan
  player.js   karakter & gerak
  viewmodel.js tangan orang pertama & barang yang dipegang
  ui.js       dialog, mini-game, layar awal/ending, menu jeda
  hud.js      HUD, prompt, toast, joystick
  phone.js    HP dalam game (chat, toko, judi, bank, jurnal)
  audio.js    efek suara & musik WebAudio
  i18n.js     bahasa Indonesia / Inggris
  state.js    state, ekonomi, simpan/muat
  data.js     konten: event cerita, toko, ending
  style.css
tests/
  state.test.js
  i18n.test.js
  browser.smoke.mjs
scripts/
  simulate.mjs
docs/
  PLAYSTORE.md
  AUDIT-V2.md
  ROADMAP.md
  TRANSLATION.md
  ASSETS.md
  screenshots/
```

## Lisensi

MIT (lihat `LICENSE`).

## Catatan

Versi ini adalah versi web yang bisa langsung dimainkan. Rencananya nanti bisa dipindah ke Godot 4 untuk export Android/desktop native; aset 3D-nya masih primitif dan bisa diganti model low-poly.
