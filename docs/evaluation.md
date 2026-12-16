# M22 — evaluasi lokal

`bun tools/benchmark.ts` memerlukan kedua HTML historis dengan SHA-256 dalam [data mentah](../evidence/benchmark.json). Pulihkan masukan tersebut di salinan kerja sebelum mengulang; perintah menimpa bukti. Hasil hanya berlaku untuk hash tercatat.

| HTML | Bita | Median navigasi (ms) | Median buka (ms) |
|---|---:|---:|---:|
| Arsip | 12.251 | 37,00 | 4,85 |
| Solid | 48.272 | 59,10 | 5,95 |

Chromium headless, `file:`, konteks offline baru tiap sampel, satu proses browser. Urutan AB/BA bergantian. Dua pasangan pemanasan dikecualikan, lalu 20 pasangan. Navigasi memakai `loadEventEnd`. Setelah fokus pada pemicu, ukur `click()` sintetis sampai pembacaan geometri sinkron. Periksa dialog terbuka, lebar positif dan fokus di dalam. Ini tidak mengukur paint, INP atau input manusia. Cache OS dan beban mesin tidak dikendalikan. Median Solid lebih tinggi pada keduanya. Perbedaan isi, CSS dan bundel mencegah atribusi ke framework saja. Satu mesin dan satu browser tidak cukup untuk generalisasi.

## Lisensi

`bun tools/licenses.ts` mencatat [hash bun.lock, versi, jalur, deklarasi dan nama berkas pemberitahuan](../evidence/licenses.json). Snapshot Linux x64: 11 devDependencies langsung, 119 instalasi lain termasuk salinan bertingkat. Hitungan berdasarkan lokasi fisik, bukan graf keterjangkauan. Tidak mencakup platform lain, browser unduhan atau audit isi bundel.

126 instalasi berlisensi permisif termasuk pilihan MIT OR Apache-2.0. Pertahankan teks lisensi, atribusi dan NOTICE yang berlaku saat redistribusi. Tinjau tujuh lokasi dengan `notices: []` terhadap sumber upstream sebelum distribusi. Untuk axe-core dan dua instalasi Lightning CSS (MPL-2.0), periksa kewajiban menyediakan sumber berkas tercakup bila didistribusikan. Atribusikan caniuse-lite (CC-BY-4.0), tautkan lisensi dan tandai perubahan bila membagikan datanya. Deklarasi manifest tidak membuktikan izin redistribusi seluruh keluaran.

### Verifikasi sumber dan keluaran — 16 Desember 2026

Tujuh lokasi tanpa berkas lokal berasal dari alat pengembangan. Pemeriksaan versi upstream:

- [Biome 2.6.11](https://github.com/biomejs/biome/tree/@biomejs/biome@2.6.11): LICENSE-MIT dan LICENSE-APACHE.
- [napi-rs wasm-runtime 1.3.0](https://github.com/napi-rs/napi-rs/blob/@napi-rs/wasm-runtime@1.3.0/LICENSE), [Panda 2.7.0](https://github.com/chakra-ui/panda/blob/@pandacss/dev@2.7.0/LICENSE.md), Rolldown [1.2.7](https://github.com/rolldown/rolldown/blob/v1.2.7/LICENSE) dan [1.5.0](https://github.com/rolldown/rolldown/blob/v1.5.0/LICENSE): MIT.
- [Bun 1.4.5](https://github.com/oven-sh/bun/blob/bun-v1.4.5/LICENSE.md): MIT untuk Bun sendiri dan deklarasi MIT untuk bun-types. Runtime Bun tidak dikemas.
- [vite-plugin-solid 2.11.17](https://github.com/solidjs/solid-vite-plugin/blob/vite-plugin-solid@2.11.17/package.json): manifest MIT. Tag ini tidak memuat teks LICENSE di akar repositori.

Metafile Bun untuk `context` menunjukkan Ajv, fast-deep-equal, json-schema-traverse dan fast-uri. Tarball menyertakan [teks lisensi](../THIRD_PARTY_NOTICES.md). Modul Vite pihak ketiga pada kedua demo berasal dari solid-js. Komentar HTML menyertakan lisensi Solid dan Panda untuk kode hasil generator. Tujuh paket di atas tidak muncul sebagai modul runtime. Periksa ulang saat dependensi berubah. Hash benchmark mendahului penyematan komentar lisensi.

## Software Engineering Standard

Pemeriksaan melalui GitHub Contents API pada `e131352e05229ac6fe1449ef3596ed0d35650d9a`:

- [GUIDE TypeScript](https://github.com/dzul-x64/software-engineering-standard/blob/e131352e05229ac6fe1449ef3596ed0d35650d9a/software-selection-standard/registry/typescript/GUIDE.md) membatasi daftar untuk penemuan kandidat. [Frontend](https://github.com/dzul-x64/software-engineering-standard/blob/e131352e05229ac6fe1449ef3596ed0d35650d9a/software-selection-standard/registry/typescript/frontend.yaml) berstatus `unresolved`, `general: null`. Solid kandidat khusus reaktivitas granular tanpa versi yang disahkan. Pertahankan sebagai pilihan demo lokal; pengukuran ini tidak mendukung klaim percepatan atau persetujuan standar.
- [Profil delivery](https://github.com/dzul-x64/software-engineering-standard/blob/e131352e05229ac6fe1449ef3596ed0d35650d9a/delivery-standard/profiles/typescript.md) menerima instalasi beku ekuivalen. `package.json` menetapkan Bun 1.4.5; `bun.lock` dan catatan instalasi di `PROGRESS.md` mendukung bagian itu. Build Solid juga memanggil Node. Catat versi Node, inspeksi tarball aktual, uji ekspor dan deklarasi pada konsumen bersih sebelum klaim distribusi. Benchmark browser tidak membuktikan gerbang tersebut atau keamanan rantai pasok.
