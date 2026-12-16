# Migrasi frontend XPRAX M15–M20

Status: pendekatan A disetujui; detail desain di bawah merupakan usulan untuk XPRAX.

## Tujuan dan pilihan

Migrasikan Dialog dan Studio ke SolidJS dan PandaCSS sambil menjaga perilaku keyboard, hasil analisis, dan penggunaan offline. Pengguna memilih migrasi bertahap agar demo lama tetap bisa menjadi pembanding. Biayanya dua build sementara. Rewrite sekaligus menyederhanakan struktur namun mempersulit isolasi regresi. Dukungan permanen banyak framework menambah beban pengujian bagi pengembang tunggal.

Pertahankan API TypeScript `packages/` bebas dari impor Solid, Panda, dan Vite. Lingkup ini tidak mencakup SSR, perubahan desain visual, model langsung, publikasi, atau perubahan registry standar global.

## Batas dan perilaku

- M15: letakkan dua entry TSX di `examples/solid/`. Gunakan Bun 1.4.5 untuk instalasi dan skrip, TypeScript strict, Vite dengan plugin Solid, serta ekstraksi CSS Panda. Pisahkan keluaran Vite dari `dist/` milik Core. Bangun masing-masing entry menjadi HTML mandiri dengan JS dan CSS inline di `artifacts/solid/index.html` dan `artifacts/solid/XPRAX_Studio.html`. Keduanya harus berjalan lewat `file://` tanpa server atau permintaan jaringan.
- M16: pakai `resolve()` dan `themes/{light,dark}.json` sebagai sumber nilai. Hubungkan token semantik Panda ke variabel CSS XPRAX untuk permukaan, teks, fokus, bahaya, dan jarak. Periksa nilai terhitung di kedua tema. Gunakan resep statis untuk varian kontrol dan variabel CSS lokal untuk warna pratinjau HEX tervalidasi.
- M17: Solid memiliki elemen dan tampilan. Panggil `mount()` sekali per elemen dialog native setelah render, lalu lepaskan lewat `onCleanup`. Gunakan `operation()` untuk simulasi konfirmasi. Pertahankan nama aksesibel, fokus awal, siklus Tab dua arah, Escape, pengembalian fokus, pencegahan submit ganda, retry dan penolakan hasil kedaluwarsa. Uji pelepasan dan pemasangan ulang.
- M18: gunakan signal untuk tema, input dan hasil Studio. Bedakan warna bawaan dari pilihan eksplisit meski nilainya sama. Setiap edit menghapus hasil dan unduhan. Pergantian tema menguji ulang input valid; Pulihkan memilih warna bawaan tema aktif. Gunakan `contrast()` dengan ambang 4,5 sebelum pembulatan. Pertahankan pesan kesalahan, label Indonesia dan JSON v1 `read-only` yang identik dengan tampilan data.

## Bukti dan keputusan peralihan

- M19: jalankan skenario perilaku yang sama terhadap HTML lama dan baru di Chromium, Firefox, WebKit offline. Periksa kedua tema, keyboard, unduhan, reflow 320 px dengan teks 200%, dan axe pada tampilan bawaan serta modal terbuka. Pisahkan pengujian contoh kontras gagal dari pemeriksaan tampilan bawaan. Simpan screenshot, hasil per browser dan SHA-256 HTML di `evidence/solid/`. Validasi instalasi frozen, build, TypeScript, Biome, Bun Test, ekspor Bun/Node dan CLI lama. `check dialog` terikat pada `dist/demo.js`; hasilnya tidak membuktikan kelayakan Solid.
- M20: catat revisi standar `software-selection-standard/registry/typescript/frontend.yaml`, versi aktual, bukti correctness, security, license, compatibility dan maintainability. Laporkan ukuran HTML dan perubahan dependensi serta biaya pemeliharaan. Tandai aspek tanpa bukti sebagai belum teruji, termasuk kompatibilitas runtime Node bila hanya diuji melalui Bun. Jangan menyimpulkan keunggulan performa dari ukuran file.
- Jadikan versi Solid pilihan pertama di README hanya jika semua uji wajib lulus dan tidak ada masalah pemblokir. Jika gagal, pertahankan tautan utama lama dan catat kasus gagal. Pertahankan artefak, ZIP, checksum, dan bukti CLI lama selama M15–M20. Penghapusan implementasi lama dan pengalihan CLI memerlukan pekerjaan berikutnya.

Pelaksana memilih versi kompatibel yang dikunci dalam `bun.lock`, teknik inlining dan pembagian komponen. Tulis tes regresi sebelum migrasi tiap alur. Catat perintah reproduksi dan hasil di `PROGRESS.md`.
