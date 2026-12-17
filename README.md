# XPRAX Dialog & Studio — experimental

Open [Solid Dialog](artifacts/solid/index.html) or [Solid Studio](artifacts/solid/XPRAX_Studio.html) offline. `bun run solid` rebuilds both from `examples/solid/` with PandaCSS and Vite. The build uses Node 26.13.1 to execute `tools/solid.ts`. See `PROGRESS.md` for evaluation and compatibility limits.

## CLI lokal

Pengguna tidak perlu checkout XPRAX. Dari checkout ini, build dan pack CLI sekali (Bun 1.4.5 atau lebih baru):

```sh
bun cli/build.ts
(cd cli && bun pm pack --destination /tmp/xprax-cli)
bun add -g /tmp/xprax-cli/xprax-cli-0.5.0-experimental.2.tgz
```

Lalu masuk ke proyek apa pun dan jalankan dua perintah pertama:

```sh
xprax --version
xprax check .
```

Contoh nyata dengan satu `index.html` berisi teks 16px `#777777` di atas `#ffffff`:

```text
xprax check · static · /tmp/project

web web:. · FAIL · 1 checked
  FAIL web.text-contrast index.html:3:78
       #777777 on #ffffff = 4.48:1 < 4.5:1
       Text #777777 on #ffffff has contrast 4.48:1, below 4.5:1.
       Use #767676 (4.54:1) for this text and re-run xprax check.

1 finding(s), 0 gap(s), exit 1
```

Hanya warna teks yang diubah menjadi `#767676`: perintah yang sama keluar `0`.

```text
xprax check · static · /tmp/project

web web:. · PASS · 1 checked

0 finding(s), 0 gap(s), exit 0
```

Output ringkas di TTY, satu dokumen JSON saat dipipe, atau `--format json|ndjson`. Exit `0` lulus, `1` temuan terverifikasi (gap tetap dilaporkan), `2` input tidak valid, target tidak didukung atau bukti belum lengkap. Perintah lain: `inspect`, `fix`, `studio`, `mcp`, `init`, `capabilities`.

Input yang didukung: HTML dengan style inline literal atau CSS lokal (termasuk custom property), proyek Flutter dengan `pubspec.yaml`, dan `xprax.json` dari `xprax init`. Pemeriksaan berjalan lokal tanpa unggahan, tidak menjalankan script proyek, tidak memasang dependensi dan tidak menulis di proyek. Media query, pseudo-class, layout browser dan state runtime tidak dievaluasi; alpha, gradient dan nilai tak terselesaikan dilaporkan sebagai gap, bukan ditebak. Rincian di [cli.md](docs/cli.md); pola Flutter di [flutter-static.md](docs/flutter-static.md); upgrade di [migration.md](docs/migration.md).

### Studio maintainer

```sh
bun install --frozen-lockfile
bun run studio
bun run studio -- --no-open
bun run studio -- path/to/project
```

`bun run studio` menjalankan `panda codegen`, `panda cssgen`, lalu Vite pada `studio/` dengan plugin Solid dan middleware yang memanggil `createStudioApi` yang sama dengan `xprax studio` (endpoint sama, bukan salinan server): HMR, source map, dan overlay error kompilasi. Argumen path memilih proyek yang diperiksa (default direktori saat ini). Studio terpasang tersedia lewat `xprax studio`; keduanya menyajikan UI yang sama.

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [agent.md](docs/agent.md) | Integrasi MCP baca-saja untuk agen, termasuk OpenCode. |
| [analyzer.md](docs/analyzer.md) | Kontrak analyzer dan pemeriksaan deterministik. |
| [advanced-analyzer.md](docs/advanced-analyzer.md) | Komposisi alpha, batas gradient, dan proposal MCP. |
| [cli.md](docs/cli.md) | Paket CLI lokal: perintah, format, Studio, MCP, repair, privasi dan batas. |
| [confirmation.md](docs/confirmation.md) | Profil konfirmasi C01–C08 dan relasi CONF-01 sampai CONF-05. |
| [context.md](docs/context.md) | Konteks aturan dan bukti melalui CLI. |
| [evaluation.md](docs/evaluation.md) | Benchmark, inventaris lisensi, dan evaluasi standar. |
| [evidence.md](docs/evidence.md) | Format evidence v2 dan aturan qualification. |
| [flutter-static.md](docs/flutter-static.md) | Pola widget Dart yang didukung dan batas ekstraksi statis. |
| [interchange.md](docs/interchange.md) | KDL, DTCG, dan pertukaran token. |
| [migration.md](docs/migration.md) | Langkah upgrade paket, evidence, HTML, dan token ke 0.5.0. |
| [CHANGELOG.md](CHANGELOG.md) | Ringkasan perubahan per versi. |
| [portable.md](docs/portable.md) | Evaluator kontras portabel JavaScript dan Python. |
| [projects.md](docs/projects.md) | Proyek Studio offline, penyimpanan, dan backup. |
| [qualification.md](docs/qualification.md) | Batas qualification dan cara mereproduksinya. |
| [ses.md](docs/ses.md) | Keputusan engineering dan verifikasi SES. |
| [software-selection.md](docs/software-selection.md) | Catatan pemilihan software lokal dan gate SES. |
| [tokens.md](docs/tokens.md) | Kontrak tema dan token DTCG. |

## Studio

Satu Studio ada di `studio/` dengan dua tab. **Proyek** menampilkan root, scope, proyek, ringkasan, temuan (rule, lokasi, rasio, pesan, verifikasi), gap, batasan dan status rescan, dengan pembaruan SSE dan tombol Rescan. **Kontras** berisi editor teks/latar: masukkan `#777777` pada tema terang lalu pilih **Uji warna**. Pilih **Gunakan #000000** untuk menerapkan alternatif hitam atau putih dengan kontras lebih tinggi. **Pulihkan** mengembalikan warna bawaan tema. **Konteks agen → Unduh JSON** mengekspor pasangan yang diuji; mengedit input menghapus hasil dan unduhan. `bun run studio` adalah dev harness Vite untuk UI yang sama; `xprax studio` menyajikannya dari CLI terpasang. See [OpenCode MCP](docs/agent.md) for direct agent access.

`contrast(text, surface)` from `xprax/analyzer` accepts two opaque `#RRGGBB` colors and checks normal text against WCAG 2.2 SC 1.4.3 before rounding. `suggestInk(surface)` returns black or white.

Run from this directory with Bun 1.4.5 on Linux x86_64:

```sh
bun install --frozen-lockfile
bun --bun playwright install chromium --only-shell
bun --bun playwright install firefox webkit
bun run check
bun run build
bun test
bun run qualify
bun tools/hosts.mjs
node tools/hosts.mjs
bun tools/cli.ts context dialog
```

Node also probes Core portability. Playwright runs under Bun. Open `artifacts/solid/index.html` after building; append `?theme=dark` for dark mode. The root `artifacts/index.html` is a frozen benchmark fixture.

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

## CLI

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
