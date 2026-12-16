# XPRAX • Audit IDDE dan blueprint M31–M38

16 Desember 2026 · [civitas-project/xprax @ 8f24f619](https://github.com/civitas-project/xprax/tree/8f24f6194aea29f364cca72c04a349126cb0a33a)

**Keputusan disahkan** — 27 domain, 273 keputusan pengembangan. **Usulan eksekusi** — M31–M38. Audit statis terhadap sumber yang ditautkan. Hasil pengujian M30 berasal dari catatan proyek. Belum ada eksekusi ulang, implementasi baru, atau persetujuan rilis.

## Sasaran pertama

Jalankan satu pemeriksaan kontras teks biasa pada latar solid melalui Web/TypeScript dan alat terminal Python mandiri. Kedua implementasi harus membaca kontrak yang sama, menemukan ketidaksesuaian yang sama dan menunjukkan bukti masing-masing. Pertahankan Dialog sebagai uji regresi. Pilihan Python dapat diganti selama pembanding tidak memanggil implementasi TypeScript.

Kasus awal memakai teks #777777 di atas #FFFFFF. Rasio sekitar 4,478 gagal pada ambang 4,5. Angka untuk tampilan boleh dibulatkan, keputusan memakai hasil sebelum pembulatan. Ini hanya menguji sepasang warna opak untuk teks biasa. Cakupan lain seperti gambar latar, transparansi, teks besar dan pengalaman manusia perlu bukti tersendiri.

## Audit konsistensi

| Keputusan terkait | Batas penerapan yang diusulkan |
|---|---|
| 3.2, 12.3, 12.11, 16.1 | 12.11 memperbarui 3.2. KDL menjadi format penulisan utama. Model bertipe menyimpan makna. DTCG JSON melayani pertukaran token dua arah. Setiap bagian punya satu pemilik per revisi. Proyek lama boleh tetap memakai berkas DTCG selama migrasi. |
| 11.7, 13.4, 26.8 | Hasil statis tidak memerlukan runtime XPRAX. Sertakan runtime hanya untuk perilaku yang memerlukannya. |
| 12.6, 15.6, 16.9 | Impor dua arah melaporkan perubahan atau kehilangan. Blokir ekspor terdampak bila makna wajib hilang. Pertahankan sumber dan modifikasi lokal. |
| 14.10, 18.7, 19.9, 20.2 | Inferensi AI menghasilkan kandidat terpisah. Compiler menerima input eksplisit dan berversi. Input dan konfigurasi sama harus menghasilkan keluaran semantik yang sama. |
| 15.4, 15.10, 23.10 | Hasil acuan berasal dari contoh uji yang ditetapkan secara independen. Kesepakatan dua program masih bisa salah. Uji manusia terpisah dari bukti teknis. |
| 20.12, 24.6, 26.11 | Jika anggaran habis, simpan hasil parsial dan alasan berhenti. Persyaratan wajib yang belum diuji tetap terbuka. |
| 21.5, 21.10, 22.4 | Pengetahuan tetap lokal secara default. Ekspor konteks atau transfer lintas proyek memerlukan kewenangan dan minimisasi data. |
| 9.2, 17.6, 27.1 | Satu monorepo dapat menghasilkan beberapa paket. Pisahkan proses hanya jika ada kebutuhan yang terukur. |

117 entri historis RC3 memiliki ruang penomoran tersendiri. Gunakan pengenal seperti DEV-12.3 untuk keputusan pengembangan dan simpan referensi RC3 asli. Pilihan 9.1 C mengikuti rumusan terakhir, yaitu bahasa sesuai subsistem.

## Kesenjangan yang terlihat pada kode

| Sumber | Temuan | Dampak |
|---|---|---|
| [PROGRESS.md](https://github.com/civitas-project/xprax/blob/8f24f6194aea29f364cca72c04a349126cb0a33a/PROGRESS.md) dan [package.json](https://github.com/civitas-project/xprax/blob/8f24f6194aea29f364cca72c04a349126cb0a33a/package.json) | M30 mencatat 30 tes dan 355 assertion. Paket eksperimental privat memiliki lima ekspor. Build Solid memanggil Node. | Pertahankan ekspor dan uji konsumen. Pisahkan build Core dari demo agar kebutuhan Node terlihat. |
| [specification/records.ts](https://github.com/civitas-project/xprax/blob/8f24f6194aea29f364cca72c04a349126cb0a33a/specification/records.ts) | 20 ID konsep, lima aturan berlingkup Dialog. Validasi skenario merujuk tabel lokal. | Target baru memerlukan registrasi aturan dan skenario yang konsisten. |
| [packages/context.ts](https://github.com/civitas-project/xprax/blob/8f24f6194aea29f364cca72c04a349126cb0a33a/packages/context.ts) | Target selain dialog ditolak. Definisi A3 dan S5 ditulis langsung. | Resolusi harus mengikuti target serta kebutuhan konsep. Jangan memaksa semua konsep masuk ke setiap hasil. |
| [tools/qualify.ts](https://github.com/civitas-project/xprax/blob/8f24f6194aea29f364cca72c04a349126cb0a33a/tools/qualify.ts) | Setelah suite sukses, lima baris pass dibuat dari teks tetap dengan lingkungan gabungan. Berkas hasil dikosongkan sebelum tes. | Suite sukses belum menunjukkan kasus mana yang berjalan pada tiap host. Kegagalan dapat menghilangkan rekaman terakhir dari berkas tersebut. |
| [tools/cli.ts](https://github.com/civitas-project/xprax/blob/8f24f6194aea29f364cca72c04a349126cb0a33a/tools/cli.ts) | Lokasi HTML serta bukti mengarah ke demo Solid. | Hash HTML tetap berguna untuk Dialog. Kontras memerlukan identitas input dan versi aturan sendiri. |
| [packages/tokens.ts](https://github.com/civitas-project/xprax/blob/8f24f6194aea29f364cca72c04a349126cb0a33a/packages/tokens.ts) dan [packages/analyzer.ts](https://github.com/civitas-project/xprax/blob/8f24f6194aea29f364cca72c04a349126cb0a33a/packages/analyzer.ts) | Resolver memakai daftar peran tertentu. Fungsi kontras menerima dua warna heksadesimal opak. | Gunakan ulang perhitungan dan bungkus dalam kontrak terbatas. |
| [docs/agent.md](https://github.com/civitas-project/xprax/blob/8f24f6194aea29f364cca72c04a349126cb0a33a/docs/agent.md) | Dua alat MCP hanya membaca data. | Pertahankan kompatibilitas dan kendali pengguna atas perubahan. |

## Urutan implementasi

### M31 · Bekukan pembanding

Catat SHA, versi tool, platform, status kerja dan hasil awal di salinan kerja terisolasi. Jalankan bun install --frozen-lockfile, bun run check, bun run build, bun test, bun run qualify dan probe ekspor pada host tersedia. Lindungi bukti sebelumnya karena qualify menimpa hasil. Cocokkan kebijakan SES yang tersedia, catat bila belum terselesaikan.

**Lulus** bila perintah, batas lingkungan dan kegagalan awal terdokumentasi. Uji bahwa lima ekspor lama tetap bisa dipakai dari konsumen terpisah. Jangan memperlakukan jumlah tes historis sebagai ambang tetap.

### M32 · Buat bukti per skenario

Identifikasi satu hasil dengan ID dan versi aturan, skenario, hash input atau artefak, versi pemeriksa, host dan kondisi yang benar-benar diuji. Ambil hasil dari eksekusi tes. Simpan per run dan ganti indeks hasil secara atomik setelah penulisan berhasil. Run gagal harus terlihat tanpa menimpa riwayat. Hasil lama tidak boleh menggantikan run terbaru yang gagal.

**Lulus** bila menghilangkan satu skenario, mengubah aturan, atau mengganti artefak membuat status terkait tidak lengkap. Simulasikan kegagalan satu host. Host lain mempertahankan buktinya. Untuk bukti relevan, kegagalan teramati menghasilkan exit 1, kekurangan bukti atau input invalid exit 2 dengan diagnosis berbeda, dan hanya kewajiban lengkap yang dapat menghasilkan exit 0. Target tanpa aturan wajib tidak boleh lulus otomatis.

### M33 · Tambahkan target kedua

Pisahkan registrasi target dari pemilihan aturan, penutupan dependensi, dan evaluasi bukti. Pertahankan API dialog. Tambahkan text-contrast melalui registrasi data dan fungsi pemeriksa yang sudah ada. Gunakan A3 sebagai alasan desain. Jangan menyimpulkan persepsi manusia. Tolak referensi tidak dikenal dan diagnosis siklus dependensi.

**Lulus** bila kedua target hidup berdampingan, bukti tidak tertukar, target asing terdiagnosis, dan menambah fixture ketiga tidak mengubah algoritma pemilih. Belum perlu plugin runtime.

### M34 · Irisan KDL 2.0 ke IR bertipe

Contoh sintaks XPRAX usulan, belum menjadi grammar resmi.

```kdl
text "example.title" {
    role "normal"
    foreground "semantic.text"
    background "semantic.surface"
}
```

Gunakan parser KDL 2.0 yang lolos fixture. Simpan ID stabil, jenis, peran, referensi token dan asal tiap nilai. Bedakan nilai eksplisit, hasil inferensi dan nilai tidak diketahui. Ekspor proyeksi JSON berversi untuk pertukaran antarruntime. Pisahkan lokasi sumber dari identitas semantik.

**Lulus** bila urutan properti yang ekuivalen tidak mengubah makna, ID ganda ditolak, token hilang menimbulkan diagnosis berlokasi dan peran yang belum diketahui tidak diasumsikan normal.

### M35 · Adapter token dua arah

Dukung dahulu grup, tipe warna sRGB opak dan alias yang dipakai contoh. Definisikan pemetaan input warna ke representasi internal dan pembulatan untuk keluaran. Pertahankan metadata yang dapat disalin tanpa interpretasi. Laporkan properti yang tidak dapat dipertahankan. Tulis hasil ke salinan sampai konflik diselesaikan.

**Lulus** bila KDL → IR → DTCG → IR mempertahankan nilai, tipe dan relasi alias pada subset yang diklaim. Uji juga impor awal dari DTCG. Siklus, tipe tidak cocok dan dua perubahan bersamaan tidak boleh merusak sumber.

### M36 · Pembanding lintas bahasa

Web/TypeScript dan terminal/Python membaca proyeksi IR yang sama dan menyelesaikan pemeriksaan secara independen. Python tidak menjalankan Bun atau mengimpor hasil keputusan Web. Bandingkan ID, status, diagnosis dan angka dengan toleransi terdokumentasi. Toleransi numerik tidak boleh mengubah klasifikasi.

| Kasus acuan | Hasil yang diharapkan |
|---|---|
| Hitam di putih | 21, lulus |
| Putih di putih | 1, gagal |
| #777777 di putih | Gagal walau ditampilkan 4,5 |
| #767676 di putih | Lulus |
| Peran teks tidak diketahui | Belum cukup bukti untuk memilih ambang |
| Latar gradien tanpa dukungan | Kemampuan tidak tersedia, tanpa klaim lulus |
| Referensi token siklik | Input ditolak sebelum evaluasi |

**Lulus** bila semua kasus cocok dengan hasil acuan dan perubahan sengaja pada satu evaluator tertangkap. Pembuktian terbatas pada pertukaran IR dan evaluasi warna. Flutter, Figma, pembacaan KDL native Python dan kesetaraan UI penuh tetap belum diuji.

### M37 · Satukan pengalaman pengguna

Studio, CLI dan MCP membaca hasil yang sama. Tampilkan nilai aktual, ambang, keputusan, asal data dan pemeriksaan yang belum tersedia. Ubah satu token untuk memeriksa invalidasi hasil dan tindakan pulihkan. Alternatif warna harus tetap berupa pratinjau sampai diterapkan pengguna. Jaga MCP tetap read-only dan batasi jalur atau isi berkas yang dikirim.

**Lulus** bila fixture yang identik memberi status konsisten pada tiga antarmuka, kedua tool lama tetap bekerja, dan perubahan input tidak meninggalkan laporan lama yang terlihat valid.

### M38 · Kualifikasi terpisah

Ulangi pemeriksaan pada build final, uji konsumen dan kedua host. Ukur ukuran keluaran, waktu pemeriksaan dingin dan hangat, memori puncak serta jumlah pemanggilan LLM. Jalur deterministik harus dapat berjalan tanpa LLM. Catat metode, jumlah sampel dan alat ukur. Bandingkan terhadap M31 untuk kasus sebanding. Catat lisensi dan perubahan kontrak publik.

**Lulus** hanya untuk profil yang memiliki bukti lengkap. Keluarkan matriks kemampuan, batas dukungan dan panduan reproduksi. Hentikan ekspansi bila manfaat berikutnya belum terukur. Tidak ada publikasi otomatis. Pertahankan ORBIT sebagai validasi aplikasi kompleks di tahap lanjut.

## Indeks seluruh keputusan

Setiap rentang memetakan keputusan ke pemeriksaan awal. Kolom terakhir menunjukkan titik penerapan pertama yang diusulkan. Sebagian kapabilitas memiliki cakupan lebih luas dari pengujian ini. Tabel ini merangkum arah keputusan dan tidak menggantikan rumusan lengkap dalam percakapan.

| ID pengembangan | Domain | Pemeriksaan representatif | Milestone |
|---|---|---|---|
| 1.1–1.5 | Identitas | Kontrak berlaku tanpa ketergantungan pada Studio atau tema. | M34 |
| 2.1–2.6 | Standar | Pisahkan kewajiban, rekomendasi, dan pilihan. Simpan alasan pengecualian. | M32 |
| 3.1–3.7 | Visual | Pertahankan DTCG, alias tiga lapis, dan dua tema. | M35 |
| 4.1–4.8 | Interaksi | Pertahankan fokus, keyboard, state terkontrol dan mandiri pada Dialog. | M31 |
| 5.1–5.8 | Komponen | Uji konsumen terpisah melalui ekspor paket. Dokumentasikan penggunaan sumber. | M38 |
| 6.1–6.8 | Pola aktivitas | Pertahankan pembatalan dan retry simulasi. Pisahkan hasil tugas manusia. | M31 |
| 7.1–7.9 | Analyzer | Temuan memuat lokasi, aturan, observasi, dan batas kepastian. | M33 |
| 8.1–8.9 | Agent | CLI dan MCP mengambil kewajiban yang relevan beserta dependensi. | M37 |
| 9.1–9.9 | Engineering | Bahasa per subsistem. Bun sebagai default. Uji keluaran standar. | M36 |
| 10.1–10.8 | Tata kelola | Catat versi, kompatibilitas, lisensi, kematangan dan migrasi. | M38 |
| 11.1–11.9 | Portabilitas | Konsumen pembanding membaca kontrak tanpa runtime TypeScript. | M36 |
| 12.1–12.11 | Semantic IR | KDL 2.0, model bertipe, identitas stabil, nilai tidak diketahui, laporan kehilangan. | M34–35 |
| 13.1–13.10 | Kemampuan | Pisahkan pemeriksaan yang tersedia, tidak tersedia, dan tidak berlaku. | M32 |
| 14.1–14.11 | Compiler | Parsing, validasi, resolusi, emisi dan pemetaan sumber deterministik. | M34–35 |
| 15.1–15.10 | Kesesuaian | Fixture independen, hasil per target dan per kemampuan. | M36 |
| 16.1–16.10 | Sinkronisasi | Tetapkan pemilik data. Uji konflik dua perubahan sebelum mengizinkan penulisan. | M35 |
| 17.1–17.10 | Adapter | Adapter tipis, diagnostik stabil dan API idiomatis. | M36 |
| 18.1–18.11 | Inferensi | Pisahkan observasi DOM dari maksud yang dinyatakan atau diduga. | M33 |
| 19.1–19.12 | Penalaran | Simpan alternatif penjelasan dan pemeriksaan pembeda ketika memberi diagnosis. | M37 |
| 20.1–20.13 | Orkestrasi | API dapat dijalankan tanpa LLM. Batasi agent pada pembacaan di tahap ini. | M37 |
| 21.1–21.12 | Pengetahuan | Simpan asal, versi, bukti bertentangan dan kondisi invalidasi. | M32 |
| 22.1–22.12 | Privasi | Proses fixture lokal. Batasi isi keluaran MCP dan data sensitif. | M37 |
| 23.1–23.12 | Eksperimen | Ulangi skenario dengan input dan lingkungan tercatat. | M36 |
| 24.1–24.12 | Optimasi | Uji kandidat kontras terhadap kewajiban dan identitas tema tanpa menerapkan otomatis. | M37 |
| 25.1–25.13 | Studio | Tampilkan temuan dan bukti melalui API yang juga dipakai CLI. | M37 |
| 26.1–26.14 | Efisiensi | Ukur biaya build, ukuran, waktu pemeriksaan dan penggunaan memori. | M38 |
| 27.1–27.14 | Delivery | Migrasi selektif, pemeriksaan SES dan batas rilis per kapabilitas. | M31–38 |

## Batas pekerjaan agent pertama

Mulai M31–M33. Pertahankan Dialog dan kontrak ekspor lama. Perlihatkan satu hasil yang sebelumnya dapat lolos meski kasus wajib hilang, lalu buktikan pengujian baru menangkap kekurangan tersebut. Jika kasus itu tidak dapat direproduksi, laporkan hasil aktual. Rekam perubahan, perintah, bukti, dan batas pengujian. Hindari rewrite global, UI baru dan penambahan orchestrator selama kontrak pemeriksaan kedua belum terbukti.

