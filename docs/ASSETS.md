# Aset 3D

Saat ini dunia dibangun dari primitif Three.js + tekstur prosedural
(`src/world.js`, `src/textures.js`, `src/npcs.js`). Itu ringan dan tanpa aset
eksternal, tapi belum setara game komersial.

## Kalau mau upgrade dengan aset gratis (CC0)

Paket yang cocok: **Kenney** (kenney.nl) atau **Quaternius** (quaternius.com),
misalnya Nature Kit, City Kit, Character Pack.

Langkah integrasi:

1. Unduh paket (biasanya GLB/GLTF), taruh di `public/models/`.
2. Muat dengan `GLTFLoader` (`three/examples/jsm/loaders/GLTFLoader.js`).
3. Karena dunia dibangun sinkron, muat model dulu di awal (`await`) sebelum
   `buildWorld`, atau ganti prop secara bertahap setelah scene siap.
4. Jangan ganti yang sudah dianimasikan (pohon bergoyang, NPC) tanpa menyesuaikan
   animasinya.
5. Catat lisensinya (CC0 tetap bagus untuk dokumentasi) di `public/models/LICENSE.md`.

## Catatan

- Saya tidak bisa memilih/mengunduh paket aset atas nama Anda secara andal di sini,
  dan integrasinya butuh keputusan art direction.
- Yang paling cepat menaikkan kesan visual: karakter pemain + NPC, rumah panggung,
  lalu pohon dan kolam.
