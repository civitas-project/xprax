# XPRAX RC3: perubahan dokumentasi dan hasil audit ulang

7 Desember 2026. RC3 memperbarui penyampaian, bukan menambah konsep atau mengubah pilihan IDDE. Nama aktif adalah XPRAX. RC1 dan RC2 dipertahankan tanpa perubahan sebagai arsip historis.

Aturan yang diterapkan: [antislop core](https://github.com/miqdadbadjuber/anti-slop/blob/main/skills/antislop/SKILL.md), blob `14d16eb780fec137de69a64f7c14c8195627f3e5`; [antislop-copywriting](https://github.com/miqdadbadjuber/anti-slop/blob/main/skills/antislop-copywriting/SKILL.md), blob `ccdeb14c078e269340667b9d1dd7d908ceebbe4f`. Aturan dibaca sebagai pedoman penulisan; tidak menjalankan kode eksternal. Perbaikan mencakup temuan 001-011; 012 adalah pemeriksaan klaim yang harus dipertahankan, bukan masalah tambahan.

| Temuan | Perubahan |
|---|---|
| 001, 003, 010 | Pembuka langsung menjelaskan pekerjaan tim. Ganti istilah abstrak di panduan dengan pertanyaan, bukti, tindakan dan batas. Istilah riset yang tepat dipertahankan di referensi. |
| 002, 004, 009 | README menunjuk panduan harian; Word dan panduan Markdown mulai dari langkah kerja serta kasus dashboard hipotetis. Semua 20 konsep mempunyai pertanyaan dan contoh bukti. Format penelitian tetap terpisah. |
| 005 | Contoh record menunjuk tindakan `ACT-DASH-TEST` yang berstatus `undetermined`, izin `pending` dan eksekusi `not_started`; kondisi serta kriteria pengujian tercatat. Tidak mengklaim uji nyata atau menyetujui rilis. |
| 006 | `01_SPECIFICATION.md` menjadi referensi konsep, konteks, hubungan sebab-akibat dan bukti; `09_OPERATIONAL_CONTRACT.md` sumber lengkap aturan tindakan, trade-off, modul, dan perubahan versi. Ringkasan tidak menggantikan sumber aturan. |
| 007 | Informasi riwayat pengambilan keputusan dipisahkan dari jalur praktisi. |
| 008 | Register pasangan memakai status C dengan legenda; alasan pembeda serta status review tetap tersedia. |
| 011 | Nama dan versi aktif diperbarui, seluruh paket handoff dibangun ulang dari sumber kanonik. |
| 012 | Angka kasus, target pilot, dan status review tetap diberi batas. Tidak ada klaim keberhasilan empiris baru. |

## Pemeriksaan akhir (cakupan editorial)

| Aturan | Hasil dan bukti |
|---|---|
| R-02 | PASS untuk pemeriksaan editorial yang dilakukan: pembuka, label langkah, pertanyaan diagnosis, dan contoh tindakan langsung; 0 em dash di Markdown aktif dan teks Word. |
| R-05 | PASS untuk struktur revisi: panduan di awal, konsep dan aturan kerja dipisahkan dari arsip keputusan dan penelitian; formulir penelitian bukan formulir harian. |
| R-16 | PASS untuk panduan praktis: instruksi menggunakan tindakan dan contoh bukti; istilah formal tetap diperlukan di referensi penelitian. |
| R-17, R-36, R-38 | PASS pada perubahan yang diperiksa: tidak menambahkan hasil eksperimen atau klaim efektivitas; contoh baru diberi label hipotetis, status pilot belum dimulai. |
| R-15, R-18, R-37 dan aturan UI/interaksi lainnya | Tidak berlaku pada audit teks ini. Tidak ada klaim kelulusan uji web atau uji pengguna. |

Cakupan: 13 Markdown asal RC2 direvisi, ditambah panduan dan catatan perubahan. Word 5 halaman (sebelumnya 9). Dokumen penelitian berbahasa Inggris yang sudah ada dipertahankan dalam register formal dan instrumen; bukan terjemahan menyeluruh. Riwayat pilihan tidak diedit; kandidat contoh pembeda tidak diuji ulang secara ilmiah. Rujukan ilmiah yang ada tidak diverifikasi ulang.

## Validasi paket

- Seluruh 117 baris keputusan sama dengan RC2; 20 ID konsep dan 190 pasangan pada dua register dipertahankan.
- 17 unit test perangkat bantu lulus. Dua contoh tindakan diperiksa dengan `policy_gate.py`: satu contoh sintetis feasible dan satu contoh sintetis undetermined; keduanya konsisten secara struktur. Lihat `TEST_RESULTS.txt`.
- Lima paket handoff dibangun ulang dengan checksum SHA-256; materi quick start ditambahkan pada paket reviewer pertama, evaluator dan fasilitator. Contoh dashboard tidak termasuk delapan kasus pilot. Kunci fasilitator dan audit internal tidak disertakan dalam paket evaluator. Referensi file yang tidak disertakan dalam paket peran dibaca sesuai jadwal distribusi.
- Word telah dirender dan semua 5 halaman diperiksa. Format panduan menggunakan tabel berdasarkan kebutuhan pencarian informasi, tanpa mengubah makna definisi formal. Tidak dilakukan uji pengguna.

Status: RC3 siap untuk review independen dengan batas yang sama seperti RC2. Keperluan akan review, validasi konstruk, reliabilitas dan efektivitas tetap terbuka. Bekukan ulang versi materi dan kriteria penelitian sebelum pengumpulan data.
