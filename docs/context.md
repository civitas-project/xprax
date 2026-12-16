# Dialog evidence review

`bun tools/cli.ts context dialog` returns compact JSON. Use `report` for readable JSON or `check` for a summary. All three read `evidence/solid/results.json` and hash `artifacts/solid/index.html`, including CSS and JS. Run `bun run qualify` after rebuilding to clear stale evidence and rerun the browser checks. Exit 1 means required failure; 2 means incomplete, invalid input or unknown target. Exit 0 means all five rules have only passing rows. This checks reported statuses, not scenario coverage or release readiness.

Agent triage before evidence collection (two commands): `bun tools/cli.ts context dialog` returned 1,819 bytes and five gaps. `bun tools/cli.ts check dialog` confirmed exit 2. Start with `name`: inspect the opened modal's accessible name before dependent containment and return checks.

`specification/records.ts` references `artifacts/XPRAX-rc3/01_SPECIFICATION.md` (0.1.0-rc3), rows 37–56 in registry order. A3 is one relational condition and also a principle of avoiding preventable access barriers. Dialog uses A3 and S5 as rationale. The assertions come from ASTRA_LOW M3–M5. `tests/context.test.ts` checks the source digest, all IDs and both quoted definitions. The 117 historical decisions remain separate from the 77 development decisions.
## Audit internal AI — 2026-12-16 (historis, sebelum M21)

CLI mencocokkan SHA-256 `dist/demo.js` dengan setiap baris bukti. Sebelumnya, satu baris dari build lain tetap menghasilkan exit 0. Sekarang ketidakcocokan menghasilkan 2, kecuali ada kegagalan eksplisit (1). Hash ini belum mencakup HTML atau CSS.

Register 05 dan contoh 10 masing-masing memuat tepat 190 kombinasi unik dari 20 ID RC3. Semua putusan independen masih Pending. Audit AI membaca contoh internal; berikut uji konseptual terarah, bukan penilaian independen:

- A3/S1: jika status akhir terlihat tetapi tidak diumumkan pembaca layar, pengguna bisa mengirim tanpa mengetahui hasilnya. Pisahkan akses pengiriman dari akses konfirmasi.
- A3/S4: jika Retry hanya menerima klik, jalur awal tetap dapat diakses tetapi pemulihan gagal bagi pengguna keyboard. Uji kedua jalur.
- S4/N2: bila instruksi tambahan menyebabkan tenggat pemulihan terlewat, kemampuan pulih ikut berubah. Tetapkan batas waktu sebelum membandingkan.

Dalam `artifacts/XPRAX-rc3/tools`, `python3 -B -m unittest test_toolkit` lulus 17 tes. Skenario `test_synthetic_counts` mengisi 64 penugasan secara deterministik. Semua 320 elemen hadir pada kontrol. Menghapus satu D dan menandai satu kesalahan kritis menghasilkan 319/320 dan menggagalkan pemeriksaan kritis. Kedua skenario berstatus `synthetic_only`. Angka ini menguji kalkulasi, bukan kualitas penilaian manusia.

Kebijakan proyek indie: review independen, pilot evaluator, dan studi pengguna bersifat opsional. Pemilik memutuskan rilis berdasarkan bukti teknis, pemeriksaan aksesibilitas, dan keterbatasan yang diketahui. Klaim ilmiah tetap memerlukan bukti yang sesuai.
