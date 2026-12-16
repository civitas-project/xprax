# XPRAX: Experience into Practice

XPRAX membantu tim UI/UX menemukan penyebab masalah pengalaman pengguna, memilih perbaikan, lalu menguji hasilnya. Mulai dari satu masalah; tidak perlu memberi skor untuk semua konsep.

Versi 0.1.0-rc3 (revisi dokumentasi). Sebelumnya bernama DSEF. Framework ini masih kandidat untuk review independen; efektivitas dan reliabilitas belum diuji pada pengguna atau evaluator nyata.

## Lima langkah

| Langkah | Yang dilakukan |
|---|---|
| 1. Context / Konteks | Siapa yang mengalami masalah? Apa tugas, situasi, atau pengalaman yang terkait? Catat tujuan jika diketahui dan batas yang berlaku. |
| 2. Problem / Masalah | Apa yang terjadi, apa yang diharapkan, dan apa buktinya? Pisahkan fakta dari dugaan. |
| 3. Diagnosis / Penyebab | Pilih konsep yang relevan, rumuskan kemungkinan penyebab, dan cari bukti pembeda. Catat hal yang belum diketahui. |
| 4. Decision / Perbaikan | Bandingkan tindakan yang mungkin. Periksa kewajiban, risiko, kelayakan, kesiapan bukti dan izin untuk tindakan itu. |
| 5. Validation / Pengujian | Tentukan kriteria sebelum pengujian atau perubahan. Periksa hasil, regresi, dan apakah perlu memperbaiki diagnosis. |

Kembali ke langkah sebelumnya jika bukti baru mengubah keputusan. Jangan memaksakan tujuan yang tidak diketahui, hasil yang belum tersedia, atau kesimpulan sebab-akibat.

## Contoh: dashboard monitoring (hipotetis)

| Langkah | Catatan |
|---|---|
| Konteks | Engineer membuka dashboard untuk mengetahui apakah server bermasalah. |
| Masalah | Dashboard memuat seluruh metrik; dalam skenario ini engineer harus mencari beberapa panel sebelum menemukan status insiden. |
| Penyebab | Hipotesis: prioritas informasi tidak sesuai tujuan (I2 Contextuality) dan hubungan antarmetrik menambah tuntutan pemrosesan (I3 Complexity). Ini belum terbukti. Periksa navigasi, rekaman sesi, dan alasan pengguna. |
| Perbaikan | Uji prototipe yang menampilkan status insiden dan komponen terdampak lebih dahulu; detail metrik tetap dapat dibuka. Bandingkan dengan desain saat ini. Kelayakan dan izin uji belum diperiksa, jadi belum boleh dijalankan atau dirilis. |
| Pengujian | Tetapkan kriteria sebelum uji: ketepatan mengenali insiden/komponen, waktu menemukan status, akses keyboard/teknologi bantu, dan kemampuan membuka metrik detail. Hasil: belum diuji. |

## 20 konsep: pilih yang relevan

Pertanyaan berikut membantu menemukan masalah, bukan instrumen skor atau definisi lengkap. Periksa kewajiban yang berlaku walaupun konsep terkait tidak disebut pengguna. Accessibility punya peran sebagai kondisi akses dan prinsip desain; jangan menghitungnya dua kali.

| ID / concept | Pertanyaan | Contoh bukti |
|---|---|---|
| H1 Perception | Apakah pengguna melihat atau mengenali target? | Uji apakah target ditemukan tanpa petunjuk. |
| H2 Cognition | Apakah pengguna memahami informasi dan tahu apa yang harus dilakukan? | Minta pengguna menjelaskan arti status atau memilih langkah. |
| H3 Affect | Apa yang dirasakan pengguna saat berinteraksi? | Tanyakan perasaan dan pemicunya; jangan menebak dari klik. |
| H4 Motivation | Apa yang mendorong pengguna untuk mulai atau melanjutkan? | Tanyakan alasan; bedakan keinginan, tekanan, dan durasi penggunaan. |
| H5 Motor Execution | Apakah pengguna dapat melakukan input fisik dengan tepat? | Amati salah tekan, gerakan dan ketepatan input. |
| I1 Familiarity | Apakah pola ini dikenal pengguna dari pengalaman sebelumnya? | Periksa pengalaman dan pengenalan pola. |
| I2 Contextuality | Apakah informasi sesuai kebutuhan dan situasi saat ini? | Cocokkan informasi dengan tujuan atau kondisi yang diketahui. |
| I3 Complexity | Hubungan atau langkah penalaran apa yang harus dipahami? | Periksa dependensi dan tuntutan pemrosesan relatif terhadap pengguna. |
| A1 Productivity | Apakah pengguna mencapai hasil dengan waktu dan usaha yang wajar? | Ukur keberhasilan, kelengkapan, waktu dan usaha bersama. |
| A2 Creativity | Apakah hasilnya baru dan tetap relevan? | Nilai kebaruan dan relevansi terhadap tujuan atau referensi. |
| A3 Accessibility | Apakah pengguna dapat mengakses dan menjalankan aktivitas dengan keterbatasannya? | Uji jalur akses, keyboard, teknologi bantu dan kebutuhan kelompok. |
| S1 Feedback | Apakah sistem memberi tahu status dan hasil tindakan dengan benar? | Bandingkan pesan yang muncul dengan keadaan sistem. |
| S2 Responsiveness | Berapa lama sistem merespons dan bagaimana waktu itu dirasakan? | Ukur latensi; catat persepsi waktu secara terpisah. |
| S3 Predictability | Apakah pengguna dapat memperkirakan akibat tindakannya? | Minta prediksi sebelum tindakan; bandingkan dengan hasil. |
| S4 Recoverability | Bisakah pengguna atau sistem memulihkan keadaan atau tujuan setelah gangguan? | Uji pemulihan dan catat data atau waktu yang hilang. |
| S5 Controllability | Bisakah pengguna mengarahkan, mengubah, menjeda atau menghentikan proses sesuai kewenangannya? | Uji kontrol yang tersedia dan apakah kontrol bekerja. |
| S6 Error Prevention Capability | Bisakah sistem mengurangi kesalahan penggunaan yang dapat diperkirakan? | Tentukan kesalahan yang dimaksud; uji kejadian atau peluangnya. |
| N1 Consistency | Apakah makna, fungsi dan perilaku selaras ketika konteksnya sama? | Bandingkan pola antarlayar dan alasan perbedaan. |
| N2 Simplicity | Apa yang bisa dihilangkan tanpa mengorbankan kebutuhan? | Bandingkan alternatif dan cek fungsi yang tetap diperlukan. |
| N3 Trust | Apakah kepercayaan pengguna sesuai dengan bukti keandalan sistem? | Bandingkan kepercayaan, bukti keandalan dan perilaku mengandalkan sistem. |

## Kapan perlu memperdalam analisis

| Jika | Lakukan |
|---|---|
| Penyebab alternatif bisa mengubah pilihan tindakan | Cari bukti yang membedakan alternatif, bukan hanya bukti pendukung. |
| Risiko, kewajiban, atau izin belum jelas | Periksa sebelum menyetujui tindakan; pertimbangkan penanganan sementara yang aman dan diizinkan. |
| Dampak berbeda antarkelompok | Periksa kelompok yang terdampak; jangan hanya memakai rata-rata. |
| Perbaikan memiliki konflik manfaat/kerugian | Bandingkan alternatif, batas wajib, risiko, biaya dan kebutuhan. |
| Beberapa sebab saling memengaruhi | Telusuri hubungan dan dampak lanjutan; grafik kausal boleh digunakan. |

Modul tambahan digunakan ketika diperlukan:

| Modul | Kapan |
|---|---|
| Experiential Evaluation | Penilaian estetika, kepuasan, atau kualitas pengalaman penting. |
| Social Interaction | Hasil tim bergantung pada tindakan dan informasi anggota lain. |
| Trust-state | Kepercayaan pengguna, bukti keandalan atau keputusan delegasi penting. |
| Error Robustness | Perlu membedakan pencegahan, toleransi dan pemulihan kesalahan. |
| Normative Governance | Periksa kewajiban, privasi, keselamatan, keadilan, otonomi dan pihak terdampak. Pemeriksaan dasar selalu berlaku; perdalam jika berisiko. |

## Keputusan dan bukti

Pisahkan apa yang diamati, dugaan penyebab, dan aturan yang wajib dipenuhi. Sebutkan sumber, batas dan alternatif bukti. Masalah berdampak besar dengan bukti lemah mungkin perlu investigasi atau penanganan sementara; dampak tinggi tidak berarti penyebab sudah terbukti.

Untuk setiap tindakan, bedakan kelayakan (`feasible`, `infeasible`, `undetermined`), rekomendasi, kesiapan bukti dan izin aktual. Eksperimen dan rilis adalah tindakan berbeda. Jangan menyetujui tindakan jika kewajiban belum diperiksa atau dilanggar. Kelayakan yang belum diketahui berbeda dari pelanggaran yang sudah diketahui. Rekomendasi bersyarat bukan izin. Sebelum uji terukur atau perubahan, tetapkan target, cara mengukur, batas regresi dan respons jika gagal.

XPRAX tidak memiliki skor UX tunggal. Gunakan skor gabungan hanya jika skala, bobot, tujuan, batas kompensasi dan sensitivitas dapat dijelaskan. Skor tidak dapat membenarkan pelanggaran kewajiban atau menyembunyikan kerugian penting kelompok pengguna.

## Catatan siap salin

```text
ID/versi catatan dan versi XPRAX:
Konteks: aktor, situasi, tujuan (jika diketahui), batas/pihak terdampak
Masalah: observasi, sumber bukti, target dan dampak
Diagnosis: konsep, dugaan penyebab, bukti, alternatif dan ketidakpastian
Perbaikan: tindakan atau penundaan, alasan, kewajiban, kelayakan, kesiapan, izin
Pengujian: kriteria sebelum tindakan, metode, regresi, hasil (jika ada), kondisi buka ulang
```

Untuk kasus yang belum selesai, tulis belum diperiksa atau tertunda beserta alasan; jangan isi hasil fiktif. Catat perubahan dan hubungkan temuan, tindakan, serta hasil ke bukti. Rujukan lengkap: 01_SPECIFICATION.md dan 09_OPERATIONAL_CONTRACT.md. Format penelitian di 07_EVALUATOR_CASES.md bukan formulir wajib untuk pekerjaan harian.
