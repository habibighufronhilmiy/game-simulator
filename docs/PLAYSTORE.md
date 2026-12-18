# Panduan Publish ke Play Store

Status: game ini adalah **web app (PWA)**. Play Store butuh **Android App Bundle (AAB)**,
jadi PWA perlu dibungkus dulu. Project ini sudah siap dari sisi web; langkah Android
butuh Android Studio/SDK dan akun Play Console.

## Yang sudah siap di repo ini

- PWA lengkap: `vite.config.js` (manifest + service worker), ikon 192/512/maskable di `public/icons/`.
- Kontrol sentuh (joystick + tombol), save lokal, privacy policy (`PRIVACY.md`).
- Build produksi: `npm run build` → folder `dist/`.

## Yang belum ada (butuh dikerjakan di mesin dengan Android SDK)

1. **Deploy web app** ke HTTPS (Netlify, Vercel, GitHub Pages, dll.). TWA butuh URL publik.
2. **Bungkus jadi aplikasi Android** dengan salah satu cara:
   - **TWA / Bubblewrap (paling simpel untuk PWA)**
     ```powershell
     npm i -g @bubblewrap/cli
     bubblewrap init --manifest https://URL-KAMU/manifest.webmanifest
     bubblewrap build
     ```
     Bubblewrap menanyakan signing key; simpan keystore-nya baik-baik.
   - **Capacitor (kalau nanti mau plugin native seperti AdMob)**
     ```powershell
     npm i @capacitor/core @capacitor/cli @capacitor/android
     npx cap init "Sunda Simulator" com.habibighufron.sundasimulator --web-dir=dist
     npm run build
     npx cap add android
     npx cap sync
     npx cap open android
     ```
     Lalu di Android Studio: Build → Generate Signed Bundle (AAB).
3. **Keystore** untuk tanda tangan aplikasi. Jangan sampai hilang, atau tidak bisa update app.
4. **Akun Play Console** (bayar sekali sekitar USD 25).

## Checklist Play Console

- [ ] Nama app: Sunda Simulator
- [ ] Deskripsi pendek & panjang (bahasa Indonesia + Inggris)
- [ ] Ikon 512×512 (`public/icons/icon-512.png`)
- [ ] Feature graphic 1024×500 (buat sendiri, tema senja + peci + pancing)
- [ ] Minimal 2 screenshot HP (`docs/screenshots/`)
- [ ] Privacy policy: isi `PRIVACY.md` di-host publik, tempel URL-nya
- [ ] Data safety: **tidak ada data dikumpulkan**, tidak ada iklan
- [ ] Content rating: jawab jujur. Ada **simulasi judi** → biasanya rating remaja/17+
      (simulasi tanpa uang sungguhan umumnya tetap diterima; jangan menambah uang sungguhan)
- [ ] Target audience: 13+/dewasa muda
- [ ] App access: semua fitur terbuka tanpa login
- [ ] Uji dulu di HP sungguhan sebelum review

## Catatan

- Iklan (AdMob) tidak bisa lewat web murni; butuh plugin native Capacitor. Donasi
  (Saweria/Trakteer) paling mudah lewat link di menu, bukan pembayaran dalam app.
- Google meminta target API level terbaru tiap tahun; Android Studio akan menampilkan itu.
- Performa di HP kelas bawah belum diukur: coba matikan bayangan kalau terasa berat.

## Kebijakan judi simulasi & keputusan monetisasi

- Game menampilkan **judi simulasi** (dadu, slot) dengan uang fiktif, tanpa uang
  sungguhan dan tanpa pembelian. Google Play umumnya mengizinkan ini, tapi isi
  kuesioner content rating dengan jujur (biasanya remaja/17+). Jangan pernah
  menyambungkan uang sungguhan atau hadiah nyata ke judinya.
- Iklan layanan judi tidak boleh ditampilkan. Kalau nanti memakai AdMob, blokir
  kategori judi di pengaturan kontennya.
- Cek aturan terbaru sebelum rilis karena kebijakan Play bisa berubah.

Rekomendasi monetisasi (diputuskan):

1. Rilis **gratis tanpa iklan** dulu: rating lebih aman dan pemain lebih nyaman.
2. **Link donasi** (Saweria/Trakteer) di menu jeda.
3. Kalau ada peminat, jual **kosmetik atau DLC cerita**, bukan pay-to-win, dan
   jangan taruh iklan di tengah gameplay.

