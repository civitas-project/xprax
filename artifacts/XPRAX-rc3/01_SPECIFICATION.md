# XPRAX: Experience into Practice

XPRAX membantu tim UI/UX menemukan penyebab masalah pengalaman pengguna, memilih perbaikan, lalu menguji hasilnya. Mulai dari satu masalah; tidak perlu memberi skor untuk semua konsep.

Versi 0.1.0-rc3 (revisi dokumentasi). Sebelumnya bernama DSEF. Framework ini masih kandidat untuk review independen; efektivitas dan reliabilitas belum diuji pada pengguna atau evaluator nyata.

## 1. Ruang lingkup

Unit analisis dapat berupa aktivitas, episode interaksi yang disengaja maupun tidak, atau konsekuensi sebelum/selama/setelah interaksi yang berkaitan cukup erat dengan sistem untuk memengaruhi analisis. Aktor dapat individual atau kolektif; dampak terhadap pihak lain dianalisis melalui aturan dan tanggung jawab. Tujuan boleh diketahui, diinferensikan, atau belum diketahui; jangan mengarang tujuan untuk memenuhi format.

XPRAX bukan teori psikologi/etika universal, bukan UX score universal, bukan metode otomatis untuk membuktikan kausalitas, dan bukan standar kepatuhan hukum atau aksesibilitas. Ketentuan eksternal tetap perlu diperiksa oleh pihak kompeten. XPRAX tidak mengklaim superior terhadap metode HCI lain.

## 2. Cara bagian-bagian bekerja bersama

```text
Pengalaman pengguna + konteks
             |
Konsep inti + faktor tambahan
             |
Dugaan penyebab <-> pola yang telah dicatat
             |
Diagnosis -> keputusan -> perbaikan
    ^                         |
    +------- pengujian -------+
```

Periksa bukti, risiko, kewajiban, izin dan perubahan versi di seluruh langkah. Empat wilayah analisis (Human, Information, Activity, System) dan prinsip lintas wilayah mengelompokkan konsep, bukan menentukan urutan sebab-akibat. Sembilan domain IDDE adalah riwayat pengembangan, bukan sembilan langkah kerja. Panduan harian: 13_QUICK_START.md. Aturan keputusan dan pengujian lengkap: 09_OPERATIONAL_CONTRACT.md.

## 3. Konsep inti (definisi yang disetujui)

Definisi dan ID mengikuti keputusan IDDE dalam 02_DECISION_LEDGER.md. Tipe menunjukkan jenis fenomena, bukan urutan sebab-akibat.

20 konsep unik, 21 penempatan; Accessibility adalah satu konsep dengan peran deskriptif dan normatif. ID di bawah stabil untuk baseline ini. Tanda pengukuran adalah contoh kandidat indikator, bukan instrumen tervalidasi.

| ID | Konsep | Tipe utama | Definisi dan batas | Contoh bukti/indikator |
|---|---|---|---|---|
| H1 | Perception | Human process | Deteksi, diskriminasi, dan pengenalan stimulus; bukan interpretasi semantik atau apresiasi estetis. | Deteksi target, kesalahan pengenalan; bukan sekadar ukuran kontras. |
| H2 | Cognition | Human process | Memahami, mengingat, mengaitkan, menalar, membentuk keputusan; bukan eksekusi atau hasil aktivitas. | Teach-back, interpretasi status, akurasi keputusan. |
| H3 | Affect | Human affective response | Respons pengalaman afektif yang relevan, termasuk perasaan, emosi, suasana hati; bukan motivasi atau kepuasan evaluatif semata. | Laporan pengguna; perilaku saja tidak membuktikan emosi. |
| H4 | Motivation | Human motivational keadaan | Keadaan yang memengaruhi inisiasi, arah, intensitas, keberlanjutan tindakan; bukan intent, engagement, atau durasi penggunaan. | Alasan memulai/melanjutkan, laporan dorongan; pisahkan tekanan eksternal. |
| H5 | Motor Execution | Human process | Pelaksanaan tindakan fisik untuk input/manipulasi; bukan seluruh aktivitas, kemampuan akses, atau keputusan. | Ketepatan input, kesalahan pemilihan, waktu gerak dalam kondisi ditentukan. |
| I1 | Familiarity | Relational property | Derajat keterkenalan berdasarkan pengalaman dan kesesuaian model mental; tidak menjamin pemahaman atau prediksi benar. | Riwayat pengalaman, pengenalan pola, penjelasan model mental pengguna. |
| I2 | Contextuality | Relational property | Derajat kesesuaian informasi dengan tujuan, aktivitas, kondisi, dan lingkungan; bukan mekanisme adaptasi. | Relevansi terhadap kebutuhan yang diketahui; relevansi belum diketahui berbeda dari rendah. |
| I3 | Complexity | Relational property | Tuntutan pemrosesan dari struktur informasi relatif terhadap pengguna/tujuan; bukan beban kognitif aktual, jumlah elemen, atau keburukan intrinsik. | Struktur dependensi, langkah inferensi, pengujian tuntutan relatif. |
| A1 | Productivity | Activity outcome | Efektivitas pencapaian hasil dengan sumber daya yang proporsional; bukan sekadar throughput atau waktu penggunaan. | Keberhasilan/kelengkapan dan waktu/usaha, dinilai bersama. |
| A2 | Creativity | Activity outcome | Hasil yang memiliki kebaruan dan relevansi terhadap tujuan; bukan banyaknya fitur atau kebebasan berkreasi saja. | Penilaian kebaruan dan relevansi terhadap konteks/referensi. |
| A3 | Accessibility | Relational condition | Kemampuan mengakses dan menjalankan aktivitas dalam keterbatasan manusia, teknologi, lingkungan; juga prinsip menghindari hambatan akses yang dapat dicegah. Bukan seluruh usability. | Uji jalur akses, termasuk teknologi bantu dan kebutuhan disabilitas. |
| S1 | Feedback | System communication mechanism | Komunikasi tindakan, proses, hasil, dan keadaan; bukan waktu respons, kebenaran inferensi pengguna, atau pemulihan itu sendiri. | Pesan/status yang muncul, isi, kecocokan dengan keadaan. |
| S2 | Responsiveness | System temporal quality | Kualitas waktu respons sistem, baik yang terukur maupun yang dirasakan pengguna; bukan akurasi, keberhasilan tugas, atau isi feedback. | Latensi terukur dan pengalaman waktu, dilaporkan terpisah. |
| S3 | Predictability | Relational property | Kemampuan pengguna membentuk ekspektasi akurat atas perilaku dan konsekuensi; bukan determinisme sistem atau konsistensi saja. | Prediksi sebelum tindakan dibandingkan hasil aktual. |
| S4 | Recoverability | System capability | Kapasitas memulihkan keadaan yang dapat digunakan atau kembali mencapai tujuan setelah gangguan; bukan pencegahan. | Uji restore, keterpulihan tujuan, hilangnya data/waktu. |
| S5 | Controllability | System capability | Kapasitas sistem memungkinkan pengguna mengarahkan, mengubah, menjeda, menghentikan interaksi dalam batas kewenangan sah; bukan persepsi kontrol atau hak normatif itu sendiri. | Uji kontrol aktual dan efektivitasnya; siapa berwenang dan pada keadaan apa. |
| S6 | Error Prevention Capability | System capability | Kapasitas mengurangi kemungkinan kesalahan penggunaan yang dapat diantisipasi; target peristiwa harus ditentukan agar pencegahan kesalahan tidak tertukar dengan pencegahan konsekuensi. | Uji kondisi rawan slip/mistake, peluang atau kejadian kesalahan dengan referensi. |
| N1 | Consistency | Normative principle | Penyelarasan representasi, makna, fungsi, perilaku sesuai konteks; bukan keseragaman mutlak atau prediktabilitas yang sudah terjadi. | Inspeksi alignment implementasi berdasarkan konteks. |
| N2 | Simplicity | Normative principle | Hilangkan kompleksitas tidak diperlukan dengan mempertahankan kebutuhan; bukan minimalisme visual atau minimisasi Complexity tanpa batas. | Alternatif yang mengurangi tuntutan dengan kebutuhan tetap terpenuhi. |
| N3 | Trust | Normative principle | Selaraskan kepercayaan pengguna dengan bukti kelayakan sistem untuk dipercaya; bukan memaksimalkan trust. | Actual Trust, Trustworthiness, bukti mismatch; reliance tidak otomatis trust. |

Aturan semantik: jangan menyamakan konsep dengan indikator, prinsip dengan mekanisme, keadaan manusia dengan atribut UI, atau hasil aktivitas dengan kontribusi desain. Tidak ada arah optimasi universal untuk Affect, Motivation, Complexity, atau kemampuan lainnya. Kebutuhan dan risiko menentukan target. Ukur Accessibility sekali sebagai kondisi; peran normatif mengatur keputusan, bukan skor kedua. Definisi Accessibility XPRAX luas; bukan pengganti definisi teknis/standar aksesibilitas disabilitas.

## 4. Konteks, hubungan sebab-akibat dan bukti

- Konteks: unit analisis, aktor/kelompok, sistem/versi, tujuan (known/inferred/unknown), episode/tugas, kemampuan dan pengalaman, kondisi teknis/fisik/sosial, sumber daya, waktu, batas sistem, pihak terdampak, constraint. Kumpulkan hanya informasi yang diperlukan; data pribadi hanya bila diperlukan dan sah. Persona adalah hipotesis, bukan bukti.
- Relevansi, kondisi/kualitas, status bukti terpisah. `not_applicable` memerlukan alasan; `unknown` berbeda dari `not_examined`, dan `poor` bukan keduanya.
- Faktor dalam kasus: konsep atau variabel yang dikaitkan dengan aktor, target, waktu dan konteks. Hubungan sebab-akibat: catat faktor asal, faktor tujuan, arah, mekanisme, kondisi, bukti yang mendukung atau menentang, alternatif dan status. Feedback loop dinyatakan dengan urutan waktu, bukan circular explanation. Arah penelusuran investigasi tidak mengubah arah hubungan.
- Hubungan sebab-akibat lintas wilayah: domain mengorganisasi konsep, bukan urutan sebab-akibat. Akar penyebab relatif terhadap target dan boundary; mekanisme teknis atau organisatoris dapat menjadi faktor eksternal. Gejala adalah observasi terhadap target, bukan bukti otomatis penyebab.
- Pengaruh gabungan: mulai kualitatif bila data terbatas; gunakan additive effect hanya pada skala dan besaran yang hendak diestimasi serta dapat dipertanggungjawabkan; uji interaksi yang material; hindari menghitung penyebab dan perantaranya dua kali. Ketiadaan bukti interaksi tidak membuktikan additivitas. Agregasi dampak kausal berbeda dari agregasi nilai alternatif.

### Status bukti (kriteria kandidat)

Tidak berupa skala angka atau probabilitas. Status selalu melekat pada **klaim spesifik**, bukan satu skor untuk seluruh record.

| Status | Kriteria kandidat |
|---|---|
| Unassessed | Belum ada pemeriksaan terhadap klaim. |
| Hypothesized / unresolved | Mekanisme masuk akal atau beberapa alternatif terbuka; belum ada bukti pembeda yang memadai. |
| Supported | Bukti relevan mendukung klaim dalam ruang lingkup tertentu; alternatif dan keterbatasan dicatat. |
| Strongly supported | Bukti langsung/konvergen atau pengujian yang membedakan alternatif material; tidak otomatis generalisasi. |
| Refuted (in scope) | Bukti yang relevan bertentangan dengan prediksi klaim yang telah dirumuskan; ruang lingkup refutasi dicatat. |
| Conflicting | Bukti material tidak konsisten dan belum direkonsiliasi; tidak dirata-ratakan secara otomatis. |

Sumber: observasi, log, laporan pengguna, pengujian, standar/constraint, inferensi, asumsi. Ketepatan sumber, asal bukti, kondisi, replikasi, dan alternatif penjelasan dinilai proporsional. Bukti tidak adanya kejadian memerlukan cakupan pengamatan yang memadai. Label status tidak menggantikan alasan.

## 5. Aturan kerja dan modul tambahan

09_OPERATIONAL_CONTRACT.md adalah sumber utama untuk kontrak langkah kerja, modul, pemeriksaan tindakan, trade-off, penghentian investigasi, pola dan perubahan versi. Gunakan bersama referensi konsep ini. Ringkasan atau contoh tidak menggantikan aturan tersebut.

## 6. Status penelitian

Gate 01 internal baseline: bounded pass; unresolved issues in `03_INTERNAL_REMEDIATION.md` and `12_RELEASE_STATUS.md` remain disclosed. RC2 introduced 190 candidate comparison examples, retained in RC3 in `10_CONTRAST_WITNESSES.md`, not 190 conclusive proofs. Gate 02 independent review: pending. Gate 03 protocol-first validation: pending; construct validity needed wherever measuring constructs, then diagnostic/intervention and efficiency evaluation. Gate 04 evidence-supported release: pending. Publication as conceptual proposal is distinct from validated release. No claim of completeness, minimality, inter-rater reliability, or superior effectiveness is established.

## 7. Rujukan pembanding (bukan bukti untuk XPRAX)

- ISO 9241-210:2019, human-centred design process: https://www.iso.org/standard/77520.html
- ISO 9241-11:2018, context-dependent usability outcomes: https://standards.iteh.ai/catalog/standards/sist/e7bea87d-b937-4484-8d83-1c60ba083408/sist-en-iso-9241-11-2018
- Nielsen, 10 usability heuristics: https://www.nngroup.com/articles/ten-usability-heuristics/ . Overlap in coverage is a comparison point, not proof of equivalence or novelty.
