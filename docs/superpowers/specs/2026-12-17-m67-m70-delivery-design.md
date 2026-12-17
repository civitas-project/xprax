# M67–M70: delivery dan verifikasi paket

Status: usulan, menunggu persetujuan.

## Tujuan dan alasan

Menyelesaikan empat milestone delivery yang tersisa dari rencana core-first:
pemakaian, migrasi, qualification tiga browser dan verifikasi paket. Hasilnya
membuat repo siap untuk rilis stabil nanti, bukan menyatakan rilis stabil.
M62 (Figma Desktop) tetap terblokir dan di luar lingkup ini.

## Sasaran

- M67: README dan indeks docs yang bisa diikuti pengguna baru, per ekspor dan
  per perintah CLI.
- M68: panduan migrasi 0.4.x ke 0.5.x, evidence v1 ke v2, HTML lama ke Solid,
  serta dokumen token KDL/DTCG.
- M69: qualification ulang di Chromium, Firefox dan WebKit, ditambah suite penuh.
- M70: verifikasi paket dari `bun pm pack` sampai konsumen bersih di Bun dan
  Node dengan TypeScript strict NodeNext.

## Non-sasaran

- Tidak menaikkan versi, tidak publish ke npm, tidak membuat tag stabil.
- Tidak mengklaim M62 selesai atau mempromosikan kandidat SES.
- Tidak menambah runtime dependency.
- Tidak meng-commit tarball build.

## Pendekatan

| Milestone | Pekerjaan | Bukti |
|---|---|---|
| M67 | Rapikan README: quick start per ekspor (`dialog`, `tokens`, `operation`, `context`, `analyzer`), contoh CLI (`context`, `check`, `report`, `catalog kdl`/`dtcg`), jalur baca docs. | README final, tautan lokal diperiksa. |
| M68 | `docs/migration.md` untuk upgrade paket, evidence v1 ke v2, HTML lama ke Solid dan dokumen token. `CHANGELOG.md` ringkas dari PROGRESS. | Dokumen, tautan sumber, pemeriksaan tautan. |
| M69 | `bun run build`, `bun run qualify`, `bun test` penuh. Reproduksi timeout WebKit yang muncul sekali; perbaiki hanya bila berulang, dengan tes. | `evidence/m67-m70/` berisi log, hasil qualification dan ringkasan. |
| M70 | `bun run build`, `bun pm pack`, inspeksi isi tarball, install di konsumen sementara, uji lima ekspor di Bun dan Node, `tsc` strict NodeNext, lalu verifikasi checksum `artifacts/`. | Daftar isi tarball, output probe, log tsc, checksum. |

Urutan: M67 dan M68 (dokumen), lalu M69 (qualification), terakhir M70 (paket),
karena verifikasi paket memakai build yang sudah diqualify.

## Bukti

Direktori `evidence/m67-m70/` berisi `commands.json`, log perintah, hasil
qualification yang disalin dari `evidence/current/`, daftar isi tarball dan
output konsumen. Checksum `artifacts/` dan `artifacts/solid/` diverifikasi ulang.
Tidak ada tarball yang disimpan di repo; pengguna membuatnya dengan
`bun pm pack`.

## Risiko dan batas

- WebKit pernah timeout 3 detik pada satu run suite paralel dan lulus saat
  diulang terisolasi. Akan direproduksi dulu; perbaikan hanya dilakukan bila
  berulang dan dapat dibuktikan.
- Tiga browser berjalan di satu mesin Linux, bukan matriks OS.
- Figma Desktop dan keputusan SES tetap terbuka.
- Qualification butuh `flock` dan library WebKit lokal sesuai README.

## Yang diserahkan ke pelaksana

- Urutan dan isi tepat setiap dokumen.
- Nama direktori bukti final.
- Apakah `CHANGELOG.md` ditambahkan (usulan: ya, ringkas).
