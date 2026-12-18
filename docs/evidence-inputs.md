# External evidence inputs (M97)

Setiap kemampuan tambahan bersifat opt-in: XPRAX tidak pernah mengumpulkan bukti
runtime sendiri, tidak membuka browser dan tidak menjalankan proyek. Pengguna
memberikan file eksplisit; tanpa file itu kemampuan tersebut tidak berjalan.

## Design · `xprax design . --policy policy.json` / `design_check`

Policy adalah dokumen JSON kecil yang menghubungkan nilai warna yang dipakai
proyek ke nama token dan menyatakan token mana yang boleh dipakai:

```json
{
  "tokens": { "#767676": "color.text.muted", "#ffffff": "color.surface" },
  "allowed": ["color.text.muted", "color.surface"]
}
```

`tokens` memetakan nilai warna literal (huruf kecil) ke nama token; `allowed`
adalah daftar nama token yang diizinkan. Sumbernya adalah inventaris token
proyek atau ekspor DTCG pemilik desain, bukan tebakan XPRAX. Warna satu-off yang
tidak dideklarasikan bukan otomatis cacat; deklarasi warna runtime menjadi gap.

## Accessibility · `xprax a11y .` / `a11y_check`

Tidak ada input tambahan: subset HTML statis yang sama dengan `check`. Nama
aksesibel diambil dari teks tombol, `aria-label`, atau `aria-labelledby` yang
menunjuk elemen statis. Id yang hilang atau label dinamis dilaporkan sebagai gap,
bukan temuan. Atribut yang diisi runtime tidak dievaluasi.

## Interaction · `xprax interaction . --trace trace.json` / `interaction_check`

Trace berasal dari harness konfirmasi eksternal (browser test, widget host atau
alat perekam milik tim), bukan dari XPRAX:

```json
{
  "schemaVersion": 1,
  "host": "xprax-interaction/1",
  "complete": true,
  "sourceDigest": "<sha256>",
  "actions": [
    {
      "action": "confirm",
      "effects": 1,
      "focusBefore": "#ok",
      "focusAfter": "#ok",
      "complete": true,
      "source": { "file": "index.html", "line": 3, "column": 5 }
    }
  ]
}
```

`sourceDigest` adalah SHA-256 dari urutan target yang ditemukan: untuk setiap
target (urut deterministik), setiap file urut, tulis path relatif + NUL + isi
byte + NUL. Trace dengan host lain, versi lain, `complete: false`, aksi tidak
lengkap atau digest basi tidak dapat menetapkan cacat; semuanya menjadi gap.

## Visual · `xprax visual . --snapshot layout.json` / `visual_check`

Snapshot berasal dari pengukuran viewport lokal yang eksplisit (misalnya
Playwright dengan ukuran viewport tetap), disimpan sebagai JSON:

```json
{
  "schemaVersion": 1,
  "viewport": [320, 640],
  "elements": [
    {
      "source": { "file": "index.html", "line": 10 },
      "visibility": "measured",
      "scrollable": false,
      "required": true,
      "bounds": { "width": 360, "height": 120 },
      "content": [360, 120]
    }
  ]
}
```

`visibility` harus `measured` dan bounds harus hasil pengukuran; tanpa bukti itu
elemen menjadi gap. Area yang sengaja dapat di-scroll (`scrollable: true`) tidak
dianggap terpotong. Geometri hanya membuktikan geometri di bawah kondisi yang
dinyatakan; penilaian estetika tetap terbuka.

## Privasi dan penyimpanan

Semua file dibaca lokal dan read-only. `.xprax/evidence/` hanya ditulis oleh
`xprax evidence --save`, dibatasi lima snapshot, dan tidak pernah berisi path
global atau rahasia. Tidak ada unggahan, telemetri atau panggilan model.
