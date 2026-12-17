# Migrasi ke 0.5.0-experimental.2

Panduan ini untuk proyek yang memakai XPRAX Core atau evidence dari 0.4.x. Kelima nama ekspor tetap: `xprax/dialog`, `xprax/tokens`, `xprax/operation`, `xprax/context` dan `xprax/analyzer`. Yang berubah adalah format evidence, isi konteks dan alur qualification.

## Sebelum upgrade

- Hentikan qualifier lama dan biarkan prosesnya keluar. Lock direktori lama berbasis penanda harus dilepas sebelum upgrade ke `flock`; lock `flock` dilepas otomatis saat proses berhenti ([evidence](evidence.md)).
- Salin atau commit seluruh `evidence/` yang ingin dipertahankan. Jangan menimpa direktori bernomor.
- Pastikan `flock` dari util-linux tersedia. Qualification dan penulisan token membutuhkannya ([README](../README.md)).

## Upgrade paket

### Di workspace XPRAX

Buat paket dari sumber yang sudah dibangun dan jalankan gate:

```sh
bun run build
bun pm pack --destination "$(mktemp -d)"
bun run qualify
bun tools/cli.ts check dialog
```

`check dialog` harus exit `0` terhadap evidence current yang baru. Rebuild dan ulangi qualification setiap kali paket berubah ([README](../README.md)). Tarball tidak disimpan di repo.

### Di proyek konsumen

Pasang tarball hasil pack di proyek konsumen, lalu jalankan build dan tes proyek itu sendiri:

```sh
bun add /absolute/path/to/xprax-0.5.0-experimental.2.tgz
```

Proyek konsumen tidak memuat `tools/`, `tests/` atau script workspace XPRAX; perintah qualification dan CLI hanya tersedia di workspace XPRAX. Kelima ekspor tetap `xprax/dialog`, `xprax/tokens`, `xprax/operation`, `xprax/context` dan `xprax/analyzer`.

### CLI lokal

`@xprax/cli` adalah paket terpisah dengan bin `xprax`. Core tetap privat dan kelima ekspornya tidak berubah.

```sh
bun cli/build.ts
(cd cli && bun pm pack --destination /tmp/xprax-cli)
bun add -g /tmp/xprax-cli/xprax-cli-0.5.0-experimental.2.tgz
xprax check .
```

Hapus dengan `bun remove -g @xprax/cli`. Perintah `bun tools/cli.ts ...` lama tetap bekerja. Lihat [cli.md](cli.md).

## Evidence v1 ke v2

- Baris v1 tetap historis dan tidak pernah dianggap current; `context` masih dapat membacanya.
- Envelope v2 mengikat baris ke nomor run, target, aturan dan versinya, digest HTML, sumber build dan fingerprint checker ([evidence](evidence.md)).
- `evidence/current/<nomor>/` menandai attempt sampai `run.json` muncul. Nomor terbesar menang, termasuk attempt yang terputus. Jangan hapus direktori bernomor.
- Exit `0` berarti lengkap dan lulus; `1` berarti kegagalan yang terverifikasi; `2` berarti absen, pending, tidak lengkap, tidak tersedia, invalid atau stale ([evidence](evidence.md)).

## HTML lama ke Solid

`artifacts/index.html` adalah benchmark beku, bukan demo aktif. Demo yang dirawat ada di `artifacts/solid/index.html` dan `artifacts/solid/XPRAX_Studio.html`; keduanya dibangun ulang dengan `bun run solid` ([README](../README.md)). Qualification memakai HTML Solid dari build saat ini.

## Dokumen token

- Simpan dokumen KDL atau DTCG asli. Catalog v1 membuang deskripsi dan relasi alias, jadi keluarannya bukan format edit ([README](../README.md)).
- Gunakan `project`, `preview` dan `approve`, atau `prepare` dari `tools/token-write.ts`, untuk perubahan yang menyimpan fingerprint. Preview dan approval tidak menulis file; pemanggil harus memegang lock sampai reread, approval dan penggantian selesai ([interchange](interchange.md)).
- Batas input 1 MiB UTF-8. Duplikat key JSON tidak bisa dipulihkan setelah parsing; kirim KDL bila dokumen aslinya KDL.
- Alpha, color space lain, tipe komposit dan ekstensi tidak didukung oleh subset token ini ([interchange](interchange.md)).

## Rollback

- Hentikan qualifier baru sebelum rollback.
- Pasang kembali paket versi sebelumnya dari revisi git lama dengan `bun pm pack`, lalu jalankan build dan tes proyek.
- Pulihkan evidence v1 yang tersimpan; jangan mencampur run v1 dan v2 dalam satu direktori.
- Verifikasi artefak: `(cd artifacts && sha256sum -c SHA256SUMS.txt)` dan `(cd artifacts/solid && sha256sum -c SHA256SUMS.txt)`.
