# Audit Game v2 — Sunda Simulator

> **Status:** audit ini sudah dikerjakan ulang berkali-kali. Yang sudah selesai:
> musik/ambience, juice, mini-game mancing 2 fase, idle NPC, tutorial, hint harian,
> kerja harian, setting grafis, fallback WebGL, versioning save, CI, lokalisasi
> ID/EN, bahasa & volume di menu, ekspor/impor save, gamepad, koleksi ikan,
> cabang cerita tambahan, dan PWA untuk subpath. Yang masih terbuka:
> aset 3D profesional (butuh artis/aset low-poly) dan merge draw call.

Ditinjau sebagai game developer: loop, feel, konten, naratif, seni, UI/UX, audio,
performa, teknik, dan kesiapan rilis.

## Ringkasan

Fondasinya sehat: satu vertical slice yang sudah bisa dimainkan dari awal sampai
ending, PWA siap, save jalan, dan tidak ada error di semua tes otomatis.
Masalahnya: game ini masih terasa seperti **prototipe yang lucu**, belum
seperti **game yang orang mau mainkan ulang atau bayar**. Yang paling kurang
bukan fitur, tapi *feel*, konten, dan suara.

## P0 — menghalangi "bagus"

1. **Tidak ada musik dan ambience.** Hanya ada SFX blip pendek. Kampung tanpa
   suara burung, air, atau musik latar terasa mati. Ini yang paling cepat
   menaikkan kesan kualitas.
2. **Tidak ada "juice" (umpan balik).** Menang judi, dapat ikan, bayar utang:
   semuanya hanya teks dialog. Kurang angka melayang (+Rp), getaran layar,
   partikel, atau animasi angka uang.
3. **Mini-game mancing terlalu tipis.** Satu bar timing, satu tombol. Setelah
   3 kali sudah membosankan. Belum ada ketegangan senar, ikan melawan, atau
   tingkat kesulitan per ikan.
4. **NPC dan dunia statis.** NPC berdiri diam; tidak ada idle, tidak ada dialog
   lingkungan, tidak ada rutinitas penduduk. Dunia terasa seperti diorama.
5. **Konten pendek dan dangkal.** 14 hari, ±15 event, 4 aktivitas utama.
   Satu run ±15 menit, tetapi sedikit yang membuat orang mau run kedua.
6. **Tidak ada onboarding.** Hanya satu baris kontrol di layar awal; pemain
   baru tidak tahu harus ngapain di hari pertama.
7. **Tidak ada tujuan harian/quest.** Pemain bergerak tanpa target kecil,
   hanya menunggu event jatuh tempo.
8. **Balancing belum diuji manusia.** Ekonomi bisa di-grind; tidak ada kurva
   kesulitan; tidak ada alasan untuk tidak selalu memilih opsi paling untung.

## P1 — penting untuk rilis serius

9. **Model 3D seadanya.** Primitif + tekstur prosedural sudah bagus sebagai
   placeholder, tetapi karakter, rumah, dan pohon masih kotak/orang-orangan.
   Butuh aset low-poly sungguhan (Blender/Kenney) untuk naik kelas.
10. **Tidak ada animasi wajah/portret di dialog.** Dialog hanya teks; nama
    pembicara tanpa gambar membuat cerita kurang hidup.
11. **Tidak ada indikator tujuan di dunia.** Ring interaksi ada, tetapi tidak
    ada marker untuk warung/pasar/pesantren dari jauh.
12. **Hanya bahasa Indonesia.** Untuk Play Store global perlu Inggris.
13. **Aksesibilitas belum lengkap.** Tidak ada remap tombol, tidak ada mode
    buta warna, kontras teks kecil di beberapa tempat, target tombol HP kecil.
14. **Tidak ada pengaturan grafis.** Bayangan + ratusan mesh bisa berat di HP
    kelas bawah; perlu opsi kualitas/adaptive pixel ratio.
15. **Save tanpa versioning/migrasi.** Kalau struktur `S` berubah di update
    berikutnya, save lama bisa aneh (sudah divalidasi minimal, belum migrasi).
16. **Tidak ada penanganan WebGL gagal.** Kalau browser tidak mendukung WebGL,
    layar kosong tanpa pesan.
17. **Tidak ada CI.** Tes ada tapi tidak otomatis dijalankan.
18. **Belum ada monetisasi.** Iklan/donasi masih rencana; versi web tanpa
    iklan adalah pilihan yang benar dulu, tetapi Play Store butuh keputusan
    (gratis + donasi link, atau AdMob native lewat Capacitor).
19. **Akses desa terasa kosong.** Bangunan besar (pesantren) hanya dialog
    flavor; belum ada interior, belum ada masuk bangunan.

## P2 — polish

20. Dukungan gamepad.
21. Achievement / koleksi ikan.
22. Cloud save / akun.
23. Shader air dan langit yang lebih bagus (gradient).
24. Transisi kamera saat dialog penting (zoom ke NPC).
25. Subtitle/kecerahan setting.

## Temuan teknis di kode

- Ratusan mesh terpisah (draw call tinggi). Perbaikan: merge geometry statis
  per material atau `InstancedMesh` untuk pohon/batu/bunga.
- `updateWorld` menulis `emissiveIntensity` ke semua material jendela tiap
  frame, padahal hanya berubah saat siang/malam berganti.
- Aksi di HP (slot, bank) tetap bisa dilakukan setelah 23:59 tanpa waktu maju.
  Dunia sudah diblokir, HP belum.
- `e_penagih` hanya sekali seumur permainan; utang baru tidak lagi dikejar.
- `e_final` tidak memberi efek apa pun; hanya teks.
- Kiriman TKI masuk lewat `sleep()` dan juga event `e_kiriman`; terasa dobel.
- `MAX_DAY` hard-coded di beberapa tempat, bukan satu sumber.
- `localStorage` yang diblokir membuat save hilang diam-diam; pemain tidak diberi tahu.
- Hotbar barang belum terhubung ke inventaris/ownership; baru kosmetik.

## 10 langkah berikutnya (urutan yang saya sarankan)

1. Musik latar + ambience (loop lembut, bisa dibuat prosedural).
2. Juice: angka melayang uang, getar layar, partikel saat mancing/menang.
3. Rombak mini-game mancing (tension + stamina ikan).
4. Idle animation NPC + dialog kecil saat didekati.
5. Onboarding 3 langkah di hari 1 + quest harian.
6. Tambah 1–2 aktivitas loop baru (kerja harian, jual ikan di pasar).
7. Balancing penuh satu run + tuning harga.
8. Portret dialog + variasi ekspresi.
9. Setting grafis/aksesibilitas + WebGL fallback.
10. Bahasa Inggris + CI + build AAB.

## Catatan jujur

Kualitas game tidak ditentukan jumlah fitur, tapi seberapa enak 10 menit pertama.
Kalau hanya boleh mengerjakan tiga hal: musik/ambience, juice, dan mini-game
mancing yang lebih dalam.
