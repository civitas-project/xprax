# XPRAX - bukti UI lokal untuk pengembang dan agen coding

Anda mengubah satu warna, satu label, atau satu layout, lalu UI rusak di tempat yang tidak terlihat di diff. XPRAX memeriksa proyek Web dan Flutter dari sumbernya, menunjukkan lokasi dan bukti yang relevan, dan membantu memverifikasi koreksi. Pemeriksaan normal berjalan lokal, offline setelah instalasi, read-only dan tanpa konfigurasi; Studio bersifat opsional.

Alur kerja mengikuti prinsip TERSE: setup singkat, bantuan otomatis, konteks ringkas dan pemulihan yang tepat. XPRAX memiliki bukti dan evaluasi UI; ia tidak menggantikan proxy, kompresi atau indeks kode TERSE.

Belum ada rilis di package index mana pun. Instalasi di bawah berasal dari checkout ini.

## Instalasi lokal yang terverifikasi

Jalur utama adalah wheel Python (Python 3.12 atau lebih baru, tanpa Bun, Node, Flutter SDK, browser, kredensial model atau instalasi XPRAX kedua):

```sh
cd python
uv sync --locked
uv build
uv venv /tmp/xprax
uv pip install --python /tmp/xprax/bin/python dist/xprax-0.6.0.dev0-py3-none-any.whl
```

Lalu dari proyek apa pun:

```sh
/tmp/xprax/bin/xprax --version
/tmp/xprax/bin/xprax check .
```

Fallback TypeScript yang lama tetap tersedia dan menjadi target rollback (Bun 1.4.5 atau lebih baru):

```sh
bun cli/build.ts
(cd cli && bun pm pack --destination /tmp/xprax-cli)
bun add -g /tmp/xprax-cli/xprax-cli-0.5.0-experimental.2.tgz
```

Hindari dua `xprax` yang saling menimpa di `PATH`: panggil executable absolut (`/tmp/xprax/bin/xprax` untuk Python, `~/.bun/bin/xprax` untuk fallback), atau pasang hanya salah satu secara global. Rollback: `uv pip uninstall xprax` lalu pakai tarball TypeScript; tidak ada migrasi data yang ireversibel.

## Check pertama

Satu `index.html` berisi teks 16px `#777777` di atas `#ffffff`:

```text
xprax check · static · /tmp/project

web web:. · FAIL · 2 checked
  FAIL web.text-contrast index.html:1:42
       #777777 on #ffffff = 4.48:1 < 4.5:1
       Text #777777 on #ffffff has contrast 4.48:1, below 4.5:1.
       Use #767676 (4.54:1) for this text and re-run xprax check.

1 finding(s), 0 gap(s), exit 1
```

Hanya warna teks yang diubah menjadi `#767676`: perintah yang sama keluar `0`. Output ringkas di TTY, satu dokumen JSON saat dipipe, atau `--format json|ndjson`. Exit `0` lulus, `1` temuan terverifikasi (gap tetap dilaporkan), `2` input tidak valid, target tidak didukung atau bukti belum lengkap.

## Review hanya yang berubah

Simpan baseline yang portabel (tanpa path absolut, run id atau timestamp), lalu bandingkan:

```sh
xprax baseline . --out baseline.json
# ... edit proyek ...
xprax compare . --baseline baseline.json
xprax review . --baseline baseline.json
```

Comparison melaporkan `introduced`, `persistent`, `resolved` dan `unverified`. Identitas memakai rule, file relatif, elemen dan pasangan warna yang diamati, bukan nomor baris, sehingga penyisipan baris lain tidak mengubahnya. Bila target/file hilang atau temuan berubah menjadi gap, item menjadi `unverified`, bukan `resolved`. Exit comparison: `0` tidak ada temuan baru, `1` ada temuan baru terverifikasi, `2` perbandingan belum dapat dipercaya (baseline tidak valid atau ada item unverified). Exit full check tetap tersimpan di `current.exit`.

## Setup agen (OpenCode)

Setup hanya menulis konfigurasi proyek, tidak pernah konfigurasi global. Untuk OpenCode V2 entri berada di `mcp.servers`:

```sh
xprax setup .            # pratinjau diff, tidak menulis
xprax setup . --apply    # tulis entri milik XPRAX
xprax doctor .           # lapor apa yang benar-benar bekerja (termasuk handshake MCP)
xprax uninstall . --apply
```

Setup mempertahankan setting lain, menolak menimpa entri yang bukan miliknya, dan menyimpan kepemilikan di `.xprax/host.json` dengan digest entri. Uninstall hanya menghapus entri yang tidak diubah pengguna. MCP stdio menyediakan tool lama (`dialog_context`, `contrast`, `text_contrast_v1`, `alpha_contrast`, `gradient_contrast`, `identity_palette`, `propose_tokens`, `confirmation_context`), `project_check`, dan tambahan `project_context`, `evidence_lookup`, `changed_only_review`, `design_check`, `a11y_check`, `interaction_check`, `visual_check`.

`propose_tokens` masih memerlukan implementasi interchange TypeScript; kandidat Python mengembalikan error eksplisit, bukan hasil palsu.

## Inspect

```sh
xprax check . --format json          # salin id temuan
xprax inspect web.text-contrast:index.html:1:42 .
```

Inspect menjelaskan rule dan versi, lokasi, certainty, nilai observed/expected, cause, konsekuensi, verifikasi dan gap yang relevan. Referensi bisa berupa id penuh, prefix atau rule id; prefix yang ambigu ditolak.

## Perbaikan: pratinjau lalu verifikasi

```sh
xprax fix .            # diff saja, tidak menulis
xprax fix . --apply    # tulis hanya literal foreground inline yang unik
```

`--apply` hanya menerima literal `color` unik yang ditulis langsung di style inline HTML. Range adalah offset byte pada file asli; sebelum penggantian atomik, digest, range, teks yang diharapkan, mode file dan scope root diperiksa ulang. Token bersama, rencana basi, sumber ambigu, symlink yang keluar root dan aksi destruktif ditolak. Proyek dievaluasi ulang dan hasil sebenarnya dilaporkan.

## Batas per platform

- Linux x86_64: jalur Python, Studio, MCP, OpenCode setup dan seluruh tes terverifikasi.
- macOS dan Windows: wheel bersifat portabel, tetapi belum diuji; jalur file dan watcher belum diverifikasi.
- Bun, Node, Flutter SDK dan browser tidak diperlukan untuk check statis Python. Flutter widget-host dan browser hanya untuk bukti runtime opsional.
- Media query, pseudo-class, cascade layer, layout browser dan state runtime tidak dievaluasi secara statis; alpha, gradient dan nilai tak terselesaikan menjadi gap, bukan tebakan.
- Figma Desktop, migrasi Rust, layanan remote dan rilis publik di luar cakupan.

## Studio

Satu UI Solid di `studio/` dengan dua tab. **Proyek** menampilkan root, scope, proyek, ringkasan, temuan (rule, lokasi, rasio, pesan, verifikasi), gap, batasan dan status rescan, dengan pembaruan SSE dan tombol Rescan. **Kontras** berisi editor teks/latar: masukkan `#777777` pada tema terang lalu pilih **Uji warna**. **Gunakan #000000** menerapkan alternatif dengan kontras lebih tinggi, **Pulihkan** mengembalikan warna bawaan tema, dan **Konteks agen → Unduh JSON** mengekspor pasangan yang diuji. Mengedit input menghapus hasil dan unduhan.

Dua host menyajikan UI yang sama:

- `xprax studio [path]` menyajikan aset Solid yang sudah dibangun dan API di loopback (`--port`, `--no-open`). Host Python memakai aset yang sama tanpa Bun atau Node.
- `bun run studio [path]` adalah harness maintainer: `panda codegen`, `panda cssgen`, lalu Vite + Solid HMR dengan middleware API yang sama.

API: `/api/result`, `/api/events` (SSE), `POST /api/rescan`, `/api/capabilities` (`{schemaVersion, api, version}`), dengan `cache-control: no-store` pada JSON. Kedua host bind loopback, menolak traversal, dan hanya menyajikan tiga aset build. Tidak ada shell, pembaca file arbitrer atau endpoint penulis sumber.

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [cli.md](docs/cli.md) | Paket CLI lokal: perintah, format, Studio, MCP, repair, privasi dan batas. |
| [flutter-static.md](docs/flutter-static.md) | Pola widget Dart yang didukung dan batas ekstraksi statis. |
| [agent.md](docs/agent.md) | Integrasi MCP baca-saja untuk agen, termasuk OpenCode. |
| [analyzer.md](docs/analyzer.md) | Kontrak analyzer dan pemeriksaan deterministik. |
| [advanced-analyzer.md](docs/advanced-analyzer.md) | Komposisi alpha, batas gradient, dan proposal MCP. |
| [confirmation.md](docs/confirmation.md) | Profil konfirmasi C01–C08 dan relasi CONF-01 sampai CONF-05. |
| [context.md](docs/context.md) | Konteks aturan dan bukti melalui CLI. |
| [evaluation.md](docs/evaluation.md) | Benchmark, inventaris lisensi, dan evaluasi standar. |
| [evidence.md](docs/evidence.md) | Format evidence v2 dan aturan qualification. |
| [interchange.md](docs/interchange.md) | KDL, DTCG, dan pertukaran token. |
| [migration.md](docs/migration.md) | Langkah upgrade paket, evidence, HTML, dan token ke 0.5.0. |
| [CHANGELOG.md](CHANGELOG.md) | Ringkasan perubahan per versi. |
| [portable.md](docs/portable.md) | Evaluator kontras portabel JavaScript dan Python. |
| [projects.md](docs/projects.md) | Proyek Studio offline, penyimpanan, dan backup. |
| [qualification.md](docs/qualification.md) | Batas qualification dan cara mereproduksinya. |
| [ses.md](docs/ses.md) | Keputusan engineering dan verifikasi SES. |
| [software-selection.md](docs/software-selection.md) | Catatan pemilihan software lokal dan gate SES. |
| [tokens.md](docs/tokens.md) | Kontrak tema dan token DTCG. |
| [evidence-inputs.md](docs/evidence-inputs.md) | Cara memperoleh input policy, trace konfirmasi dan snapshot layout (opt-in). |
| [m89-m100 compatibility](evidence/m89-m100/compatibility.md) | Matriks kompatibilitas, perbedaan dan budget resource. |

## Maintainer

```sh
# Python (jalur utama)
cd python
uv sync --locked
uv run --frozen ruff check .
uv run --frozen ruff format --check .
uv run --frozen pyright
uv run --frozen pytest
uv build

# TypeScript fallback dan Studio
bun install --frozen-lockfile
bun run check
bun run build
bun test
bun run qualify
bun run studio
```

CI menjalankan workflow `Verify` dan `cli` yang lama ditambah workflow Python dengan dependensi terkunci dan konsumen wheel bersih. Evidence M89–M100, termasuk baseline beku, parity, resource dan rollback, ada di [evidence/m89-m100](evidence/m89-m100/).

## Demo Solid dan Dialog

Buka [Solid Dialog](artifacts/solid/index.html) atau [Solid Studio](artifacts/solid/XPRAX_Studio.html) offline. `bun run solid` membangun ulang keduanya dari `examples/solid/` dengan PandaCSS dan Vite (Node 26.13.1 untuk `tools/solid.ts`). Lihat `PROGRESS.md` untuk evaluasi dan batas kompatibilitas.

`contrast(text, surface)` dari `xprax/analyzer` menerima dua warna opaque `#RRGGBB` dan memeriksa teks normal terhadap WCAG 2.2 SC 1.4.3 sebelum pembulatan. `suggestInk(surface)` mengembalikan hitam atau putih.

## Core API

| Ekspor | Kegunaan |
|---|---|
| [`xprax/dialog`](#dialog) | Memasang dialog native secara headless. |
| [`xprax/tokens`](docs/tokens.md) | Me-resolve tema menjadi aturan CSS `:root`. |
| [`xprax/operation`](#dialog) | Penjaga attempt konfirmasi yang dipakai simulasi Dialog. |
| [`xprax/context`](docs/context.md) | Mengambil aturan dan bukti yang terpilih. |
| [`xprax/analyzer`](docs/analyzer.md) | Menghitung kontras teks dan menyarankan warna tinta. |

```ts
import {mount} from "xprax/dialog";
import {resolve} from "xprax/tokens";
import {operation} from "xprax/operation";
import {context} from "xprax/context";
import {contrast, suggestInk} from "xprax/analyzer";
```

## CLI lama

```sh
bun tools/cli.ts context dialog
bun tools/cli.ts check dialog
bun tools/cli.ts report dialog
bun tools/cli.ts check confirmation
bun tools/cli.ts check text-contrast fixtures/pair.json
bun tools/catalog.ts kdl < fixtures/platform.kdl
bun tools/catalog.ts dtcg < themes/light.json
```

Exit `1` berarti kegagalan, `2` berarti bukti atau input belum lengkap atau tidak valid.

## Integration

`bun run core` builds the five JS exports and declarations without the demos. Full checks need Node, Playwright browsers and Python 3. See [current evidence](docs/evidence.md), [KDL and tokens](docs/interchange.md), [portable checks](docs/portable.md) and [qualification](docs/qualification.md).

Run `bun pm pack --destination "$(mktemp -d)"` after building. Install the resulting private tarball with `bun add /absolute/path/to/xprax-0.5.0-experimental.2.tgz`. Existing Core imports still work. Rebuild and rerun qualification after upgrading. Solid examples and MCP run from this workspace. Qualification and atomic token writes require Linux `flock` (util-linux). See [engineering decisions and verification](docs/ses.md).

See [offline projects](docs/projects.md), [confirmation profile](docs/confirmation.md), [contrast and MCP proposals](docs/advanced-analyzer.md), and [Flutter](adapters/flutter/README.md). Export resolved values with `bun tools/catalog.ts kdl < fixtures/platform.kdl` or use `dtcg` for JSON. The CLI accepts up to 1 MiB of UTF-8. Catalog v1 discards descriptions and alias relationships. Keep original documents for edits.

For Figma Desktop, create a development plugin for Figma Design without UI. Keep the generated manifest and replace its main JS file with output from `bun tools/figma.ts fixtures/platform.kdl 18`. The last argument is pixels per rem. Run once in a disposable document. Each run creates a new XPRAX collection. Verify `semantic/gap` equals 9 and `semantic/text` matches `ink` (RGB 0, 0.5, 1). Record host version and observed values before stable release.

## Dialog

Mount `mount(dialog, options)` from `xprax/dialog` on a connected, initially closed native dialog after rendering. Use a labelled heading, short description, live feedback and action footer as in the example. Put Cancel first. Bind triggers to `request(true)` and dismiss buttons to `request(false)`. Backdrop does nothing. Escape requests close. For uncontrolled mode use `defaultOpen`; for controlled mode supply `open` and accept `onOpenChange(next, reason)` with `update(next)` or veto by not updating. Native close is reconciled on its queued event. Supply a focusable fallback heading. Call `dispose()` before removing markup. Use one owner; do not mutate `open` attributes. Tab wrap covers ordinary light-DOM controls in document order, not shadow trees or positive tabindex.

See `docs/tokens.md` for customization. The mock uses `xprax/operation` to guard each attempt. Only explicit confirmation starts the timer. Cancel before submission has no effect; Close during pending leaves the timer running. Reload resets the simulation.

## Qualification boundaries

For this solo project, independent framework review, the evaluator pilot and participant studies are optional research. They do not block development or software releases. The owner decides whether to release based on technical checks, accessibility checks and known limitations. No external recruitment is required.

The owner reported working keyboard, screen reader, zoom and both themes. Browser/AT versions and zoom levels were unspecified. See PROGRESS.md for tested scope. These checks do not establish the framework's empirical effectiveness.

## Void Linux x86_64 WebKit 2405

Before `bun test`, if ICU 74 and libsystemd.so.0 are unavailable, use rootless Podman to extract the tested Ubuntu libraries into a fresh user cache. `tests/browsers.ts` preloads them only for WebKit because its launcher overwrites LD_LIBRARY_PATH. Other hosts with native dependencies need no cache.

```sh
out=$(mktemp -d)
podman run --rm -v "$out:/out" -w /out docker.io/library/ubuntu@sha256:2cdbdced2e493da98397988c0b9d4da21e8d4e4294a9bda51ee17d2df95e246a bash -ec '
apt-get update -qq
apt-get download libicu74=74.2-1ubuntu3.3 libsystemd0=255.4-1ubuntu8.19
for package in *.deb; do dpkg-deb -x "$package" /out; done'
mkdir ~/.cache/xprax-webkit-2405 && cp -a "$out/usr/lib/x86_64-linux-gnu/." ~/.cache/xprax-webkit-2405/
```

New software targets Apache-2.0; new specification and documentation target CC BY 4.0. Input protocols and dependencies retain their own rights. No redistribution of RC3 sources.
