# Roadmap

Status pekerjaan besar. `[x]` selesai, `[ ]` belum.

## Fase 0 — bug yang tersisa

- [x] Tombol "Lanjutkan" tidak muncul setelah tamat (clearSave menghapus save + cadangan)
- [x] Layar boot tidak menutupi pesan error WebGL
- [x] Overbayar di event penagih (payPartial)
- [x] Tenggat utang tidak diperpanjang saat pinjam lagi

## Fase 1 — inti permainan seru

- [x] Tiga meter: kepercayaan Teteh, harapan Dul, kendali diri Bapak
- [x] Meter godaan judi (menang naik lebih banyak; mancing/kerja menurunkan; pilihan "sadar" terkunci di 70+)
- [x] Ekonomi bertekanan: biaya harian, mancing dibuff, bot simulasi 10.000 run
- [x] Rekap harian setelah tidur (uang, biaya, meter, pesan Teteh)
- [x] Energi dengan konsekuensi (begadang mengurangi energi & zona mancing)
- [x] Tujuan harian + kompas penanda arah
- [x] Ikon dampak pilihan (❤️ 🎓 🧠 🎲 💰 💸)

## Fase 2 — konten dan replay

- [ ] 60+ event acak bertag (baru 32, sistem pemilihan bertimbang + prioritas event belum pernah dilihat untuk NG+)
- [ ] Alur karakter penuh (sudah ada ikatan + event khusus tiap karakter)
- [x] 3 aktivitas baru: jual ikan harga naik-turun, ojek, jaga warung
- [x] Agensi keluarga: kirim uang, telepon Teteh, kunjungi Dul
- [x] Ending bertambah (5 → 8) + epilog per anggota keluarga
- [x] Galeri ending (ditampilkan di layar awal)
- [x] New Game+ (skill & koleksi terbawa)
- [x] Tingkat kesulitan: Santai, Normal, Pinjol Ganas
- [x] Cuaca (hujan/mendung/cerah memengaruhi tampilan & harga ikan)
- [ ] Spot mancing kedua (sungai) dengan ikan berbeda menurut waktu
- [x] Motor/mobil membuka manfaat baru (ojek; mobil menaikkan kepercayaan)

## Fase 3 — polish dan rilis

- [ ] Aset 3D low-poly (Kenney/Quaternius) + interior rumah/pesantren
- [~] Musik: petikan kecapi & suling prosedural sudah ada; azan butuh rekaman asli
- [x] Gabungkan geometri statis per material (draw call turun)
- [ ] Uji 30 fps di Android kelas bawah (butuh perangkat)
- [x] Aksesibilitas: remap tombol, mode buta warna, aria-live
- [ ] Multi save slot + pengaturan gamepad (gamepad dasar sudah ada)
- [x] Play Store: kebijakan judi simulasi & keputusan monetisasi didokumentasikan
