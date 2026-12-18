# XPRAX 0.5.0-experimental.2

[M71–M78 evidence](evidence/m78/): 70 Bun tests, qualification 12/12, Flutter 5 tests. Confirmation C01–C08 matched the shared oracle on Chromium, Firefox, WebKit and the Flutter test host. The M71 diagnostic divergence is resolved. Figma Desktop remains unverified. Stable release remains open.

[Core-first evidence](evidence/core-first/): 55 Bun tests, 642 assertions, qualification 12/12. Flutter 3.50.1: 3 tests passed. Core 266,948 bytes vs M38 264,819. Median cold/warm checks 264.43/0.167 ms vs 260.62/0.170 ms. Figma generator tested with a simulated API only. M62 and stable release remain open.

## M67–M70 · delivery

- [x] M67: README memuat indeks dokumentasi, tabel lima ekspor Core dan contoh CLI; tautan lokal diverifikasi.
- [x] M68: [migration.md](docs/migration.md) mencakup upgrade paket, evidence v1 ke v2, HTML lama ke Solid, dokumen token dan rollback; [CHANGELOG.md](CHANGELOG.md) merangkum empat versi.
- [x] M69: Build ulang dan `bun run qualify` (12 tes, Chromium/Firefox/WebKit). `bun test` lulus 70 tes (831 assertions) pada dua run penuh; satu run sebelumnya timeout di `solid webkit dark` saat mesin berbeban, lalu lulus terisolasi. Bukti di [evidence/m67-m70](evidence/m67-m70/).
- [x] M70: Tarball `0.5.0-experimental.2` berisi 13 file tanpa sumber, tes atau bukti yang bocor; probe lima ekspor lulus di Bun dan Node, `tsc` strict NodeNext bersih, dan checksum `artifacts/` cocok.

M62 (Figma Desktop) dan rilis stabil tetap terbuka. Tidak ada version bump.

## M79–M88 · CLI produk lokal

Checkpoint per milestone; evidence in [evidence/m79-m88](evidence/m79-m88/).

- M79 PASS: `tools/confirmation.ts` validates host, run, digest, interruption, row shape and required details before analysis, evaluates each accepted record once and derives status, gaps, diagnostic and exit from the same outcome. `interchange/relationships.ts` aligns rows per scenario so a missing middle row stays its own rule. `interchange/repair.ts` refuses a CONF-03 claim without two original effects and a comparable attempt. `verify.sh` propagates Bun and Node probe failures. Command: `bun test tests/confirmation.test.ts tests/relationships.test.ts tests/repair.test.ts tests/package-verify.test.ts` → 12 pass.
- M80 PASS: `cli/src/contract.ts` (typed adapter boundary and evaluation result), `cli/src/discover.ts` (Web, Flutter, mixed, unsupported, ignored, symlink loop, traversal limits, versioned `xprax.json`) and `xprax init`. Command: `bun test cli/tests/discovery.test.ts` → 6 pass. Source bytes and directory entries are unchanged; a `postinstall` sentinel never runs.
- M81 PASS: `cli/src/html.ts` (parse5 with source spans), `css.ts`, `web.ts` and `evaluate.ts`. The 16px `#777777` example fails at 4.478, `#767676` passes, a runtime background becomes a gap, a shared custom property resolves, a hidden element is non-applicable and the boundary is compared unrounded. Command: `bun test cli/tests/web.test.ts` → 5 pass.
- M82 PASS: separate `cli/` package (`@xprax/cli`, bin `xprax`) built by `bun cli/build.ts`. The packed tarball was installed in a clean consumer: `--help`/`--version` outside a project, all three M81 cases offline, TTY text versus piped JSON, and exits through a pipe. Command: `bun test cli/tests/installed.test.ts` → 5 pass.
- M83 PASS: `bun run studio` serves the Solid stack with Vite HMR from `examples/solid/dev.html`; `xprax studio` serves bundled assets on loopback with port fallback, `--no-open`, traversal rejection, SSE rescan and watcher shutdown. Command: `bun test cli/tests/studio.test.ts tests/studio-dev.test.ts cli/tests/installed.test.ts` → 4 Studio tests pass (2 source Studio, 1 dev server, 1 installed Studio). A manual check found the packaged Studio returned 404 because `cli/build.ts` copied assets from the wrong directory; it now copies `cli/src/assets`, and the installed test covers the packed binary. Real browser click-through remains unrun in this headless environment.
- M84 PASS: `--format ndjson` with a validating consumer. MCP moved to `tools/mcp-protocol.ts` with the legacy server unchanged; `xprax mcp` adds a read-only `project_check` scoped to the root. JSON, reassembled NDJSON, Studio and MCP agree on one controlled result. Command: `bun test cli/tests/streaming.test.ts` → 2 pass.
- M85 PASS: `xprax inspect` explains one finding; `xprax fix` previews a diff and `--apply` writes only a unique directly authored foreground literal after rechecking digest, range, scope and expected text, preserving other bytes and the file mode. Command: `bun test cli/tests/fix.test.ts` → 5 pass.
- M86 PASS: static Dart extraction in `cli/src/flutter.ts` (pattern in [flutter-static.md](docs/flutter-static.md)) feeds the same evaluator as Web; the adapter contract is versioned with explicit registration only. Command: `bun test cli/tests/flutter.test.ts` → 4 pass.
- M87 PASS: `bun cli/measure.ts` records method, hardware, runtime, fixture size, repeats and raw samples. The in-memory session cache is keyed by content hashes of every file an adapter read plus config, adapter and rule version; concurrency is bounded and `--low-resource` serializes it. Command: `bun test cli/tests/session.test.ts` → 2 pass. Medians: cold 73 ms, first finding 171 ms, total 175 ms, incremental 16 ms, peak RSS 66.9 MiB, CPU 14.8 ms.
- M88 PASS: full workflow on the final tree: install, check, build, both checksum sets, 111 tests across 35 files, qualification 12, `tools/measure.mjs`, Flutter analyze and test, confirmation, package verification and `git diff --check` all exit 0. A manual Studio check found the packaged binary served 404 for its assets; the build copy was fixed and an installed-Studio test added. CI now separates the CLI integration job from the browser/Flutter job. README separates user and maintainer paths; [cli.md](docs/cli.md) and [flutter-static.md](docs/flutter-static.md) document formats, privacy, prerequisites and deferred features. Final CLI tarball `@xprax/cli 0.5.0-experimental.2` (6 files, sha256 `6f0cd515…`) was installed into a clean consumer and the external checks reran against it. Evidence: [commands](evidence/m79-m88/commands.json), [summary](evidence/m79-m88/summary.json), [resources](evidence/m79-m88/resources.json), [tests](evidence/m79-m88/logs/08-test-final.log). No commits or publication.

## M89–M100 · Python-first UI/UX tooling

Checkpoint per milestone; evidence in [evidence/m89-m100](evidence/m89-m100/). Baseline HEAD `1c0a14f`; no commits or publication.

| Milestone | Status | Paths | Command (exact) | Result | Evidence | Next unresolved check |
|---|---|---|---|---|---|---|
| M89 freeze behavior | PASS | `evidence/m89-m100/baseline/` | `python3 evidence/m89-m100/baseline/runner.py --xprax /tmp/opencode/m89/consumer/node_modules/.bin/xprax --self-test` | 14 kasus beku lulus; mutasi verdict terdeteksi | `baseline/expected.json`, `runner.py` | – |
| M90 known defects | PASS | `cli/src/flutter.ts`, `cli/src/app.ts`, `cli/src/ndjson.ts`, `cli/src/main.ts`, `cli/tests/flutter-structure.test.ts`, `cli/tests/streaming-barrier.test.ts` | `bun test cli/tests` | 42 lulus; warna sibling menjadi gap, finding streaming sebelum target kedua dilepas | log di `evidence/m89-m100/logs/` | – |
| M91 Python domain | PASS | `python/pyproject.toml`, `python/uv.lock`, `python/src/xprax/domain.py`, `python/src/xprax/rules.py` | `uv build` lalu install wheel ke venv terpisah | Wheel di luar checkout berjalan tanpa Bun/Node; threshold tanpa pembulatan, koordinat, alias siklik, rule baru teruji | `python/dist/…whl`, `tests/test_domain.py` | – |
| M92 discovery + Web | PASS | `python/src/xprax/discover.py`, `html.py`, `css.py`, `web.py` | `uv run --frozen pytest tests/test_discovery.py tests/test_web.py` | 16px #777 → 1, #767676 → 0, background runtime → 2; isi direktori tidak berubah; sentinel tidak berjalan | `tests/test_web.py` | – |
| M93 Flutter + shared semantics | PASS | `python/src/xprax/dart.py`, `flutter.py`, `python/tests/test_flutter.py` | `uv run --frozen pytest tests/test_flutter.py` | Regresi sibling M90 lulus; pasangan Web/Flutter sepakat; nama file relatif berulang tetap terpisah per target | `tests/test_flutter.py` | – |
| M94 CLI, streaming, repair | PASS | `python/src/xprax/cli.py`, `ndjson.py`, `fix.py`, `session.py`, `python/tests/test_streaming.py`, `test_fix.py`, `test_cli.py` | `uv run --frozen pytest tests/test_streaming.py tests/test_fix.py tests/test_cli.py` | Barrier, CRLF, prefix non-ASCII, edit bersamaan, idempotensi, rollback, broken pipe exit 2; inspect memilih target yang benar | `tests/` | – |
| M95 agent workflow | PARTIAL | `python/src/xprax/setup.py`, `mcp.py`, `evidence.py`, `python/tests/test_setup.py`, `test_mcp.py`, `test_evidence.py` | `uv run --frozen pytest tests/test_setup.py tests/test_mcp.py tests/test_evidence.py` | Setup dua kali, doctor dengan handshake nyata, tool MCP, evidence stale setelah edit, uninstall hanya entri milik XPRAX | `tests/` | `propose_tokens` belum diport; kandidat mengembalikan error eksplisit |
| M96 edit regressions | PASS | `python/src/xprax/compare.py`, `python/tests/test_compare.py` | `uv run --frozen pytest tests/test_compare.py` | Dua temuan dari CSS bersama, penyisipan baris diabaikan, satu repair → satu resolved, dynamic → unverified; incremental = full scan | `tests/test_compare.py` | – |
| M97 evidence model | PASS | `python/src/xprax/external.py`, `python/tests/test_external.py` | `uv run --frozen pytest tests/test_external.py` | Design, accessibility, interaction dan visual masing-masing valid/defect/inconclusive; CLI dan MCP memeriksa ulang | `tests/test_external.py` | – |
| M98 Studio continuity | PASS | `python/src/xprax/studio.py`, `python/src/xprax/assets/`, `evidence/m89-m100/studio-browser.mjs`, `maintainer-hmr.mjs` | `bun evidence/m89-m100/studio-browser.mjs` dan `bun evidence/m89-m100/maintainer-hmr.mjs` | Wheel terpasang dengan PATH tanpa Bun/Node: HTTP, aset, klik tab, evaluasi kontras, deteksi perubahan SSE, penolakan run usang, shutdown exit 0; HMR maintainer memperbarui DOM di browser dan sumber dipulihkan | `studio/browser.json`, `studio/browser.png`, `studio/hmr.json` | – |
| M99 measure + rollback | PASS | `evidence/m89-m100/measure.py`, `rollback.py`, `compatibility.md`, `resources.json`, `rollback.json` | `python3 evidence/m89-m100/measure.py` lalu `python3 evidence/m89-m100/rollback.py` | 5 repetisi per kasus; kandidat lebih lambat di wall time tetapi jauh lebih rendah RSS; rollback ke TS berhasil, evidence tetap terbaca | `resources.json`, `rollback.json`, `compatibility.md` | Review budget wall time saat mesin sepi |
| M100 qualify + document | PASS | `README.md`, `.github/workflows/python.yml`, `evidence/m89-m100/` | Lihat `evidence/m89-m100/final-gates.log` | Semua gate TS lama dan Python baru dijalankan ulang pada tree akhir | `final-gates.log` | Rilis publik tetap di luar cakupan |

Ruling: dokumentasi default lokal diarahkan ke Python karena M89–M99 lulus; fallback TypeScript dan instruksi rollback dipertahankan. Biaya bila salah: pengguna yang memerlukan performa Bun dapat kembali ke tarball lama tanpa migrasi data.

## Unified Studio

- PASS: satu UI Solid di `studio/` dengan tab **Proyek** (proyeksi hasil CLI, SSE, Rescan) dan **Kontras** (editor lama lengkap), disajikan oleh `xprax studio` (Bun, aset build di `cli/dist/assets`) dan `bun run studio` (Vite + middleware API in-process). Design: [2026-12-17-unified-studio-design.md](docs/superpowers/specs/2026-12-17-unified-studio-design.md). API bersama: `cli/src/studio-api.ts`.
- Review independen: 0 Critical, 5 Important, semuanya diperbaiki. `fs.allow` tidak lagi memuat root proyek; rescan diserialkan dan cache menolak hasil ekstraksi yang inputnya berubah; watcher menonton `TargetResult.inputs` (CSS terhubung, Dart); race fetch/SSE di UI dihilangkan; smoke test Chromium menutup tab Proyek/Kontras dan Rescan.
- Perintah: `bun run check` exit 0 (113 file, 1 warning lama); `bun test` exit 0, **114 tes lulus** di 36 file; `bun cli/build.ts` exit 0. Manual: `/`, `/app.js`, `/app.css`, `/api/result`, `/api/capabilities` 200; aset tak dikenal 404; `--port 70000` exit 2. `artifacts/solid` checksum tetap OK.
- Ukuran: `cli/dist/xprax.js` 345.463 byte, `cli/dist/assets` 63.376 byte (total +65.126 byte, ~18,9% dari baseline 343.713). Tidak ada commit.

## Post-M78 · pembersihan repo

- `XPRAX_Review_Ready_RC3.zip` dihapus karena isinya identik dengan `artifacts/XPRAX-rc3/` yang terverifikasi.
- `artifacts/XPRAX_Dialog_Demo.zip` dihapus karena byte-nya identik dengan `artifacts/index.html`. Tarball 0.4.0-experimental.1/2, 0.5.0-experimental.1 dan 0.5.0-experimental.2 dihapus: yang lama sudah digantikan, dan yang terbaru tidak lagi cocok dengan sumber saat ini (dibuat ulang dengan `bun pm pack` saat rilis). `artifacts/SHA256SUMS.txt` diperbarui; catatan checksum M78 tetap historis.
- Dokumen instruksi M71–M78 dan rencana/desain Solid-Panda yang sudah selesai dihapus. Rencana core-first dipertahankan karena M59–M62 dan M67–M70 masih terbuka.

## M71–M78

- [x] M71: Baseline at `397c81e`. The multi-fault input gave JavaScript invalid/alias-cycle and Python unsupported/gradient, plus Python invalid after reversal. Raw bytes and outputs in [evidence/m71](evidence/m71). Open M62 and M67–M70 checks remain mapped to the core-first plan.
- [x] M72: Deterministic precedence and iterative alias resolution in `interchange/evaluate.ts` and `tools/contrast.py`. The M71 input now returns invalid/alias-cycle/null in every order; 7 original and 13 additional cases match. Evidence: [evidence/m72](evidence/m72).
- [x] M73: `interchange/interaction.ts` compiles `fixtures/atlas.kdl` to [atlas.json](fixtures/atlas.json), [origins](fixtures/atlas-origins.json) and [digest](fixtures/atlas.sha256) via `tools/atlas.ts`. Invalid fixtures report a stable code and source line. Tests: `tests/interaction.test.ts`.
- [x] M74: `examples/atlas.ts` binds `packages/dialog.ts` and `packages/operation.ts`. `tests/atlas.test.ts` ran C01–C08 on Chromium, Firefox and WebKit with Tab containment, Escape, both themes and axe. Evidence: [evidence/m74](evidence/m74).
- [x] M75: `adapters/flutter/lib/confirmation.dart` and `test/atlas_test.dart` decode the same fixture after checking its digest. Flutter 3.50.1: 5 tests passed, analyze clean. Evidence: [evidence/m75](evidence/m75). Widget tests do not cover a phone or screen readers.
- [x] M76: `confirmation` target with CONF-01 to CONF-05. `interchange/relationships.ts` separates predicted graph defects from observed defects. Each seeded defect produces its rule; valid traces stay clean. CLI and MCP expose `confirmation_context`. Evidence: [evidence/m76](evidence/m76).
- [x] M77: `interchange/repair.ts` recommends a repair for CONF-03 and keeps both causes open when counts cannot separate them. Fixture tests verify C03 after each known repair and rerun C02, C04 and C05. Evidence: [evidence/m77](evidence/m77).
- [x] M78: [Commands](evidence/m78/commands.json) all exited 0, including the Core build without Node on PATH, `bun test` (70 passed), qualification (12 tests), offline measure (Bun and Node probes, strict NodeNext), Python, Flutter analyze and test, cross-host confirmation, and both checksum sets. [Metrics](evidence/m78/metrics.json) show 196,474 Core bytes vs 195,894 at M71, median cold 388.10 vs 266.04 ms and warm 0.262 vs 0.172 ms, peak RSS 97,844 vs 97,780 KiB. Cold timing varied with machine load; no predeclared budget was exceeded.

## Post-M38 · 0.4.0-experimental.2

Linux directory locks release on exit. `tools/token-write.ts` adds atomic replacement after preview approval. `bun run check`, build, 45 tests (553 assertions), qualification (12 tests, 186 assertions), installed Bun/Node probes and strict NodeNext passed. M38 reports describe the earlier snapshot.

## M31–M38

- [x] M31: [isolated baseline](evidence/m31/baseline.json), 8 commands passed, 30 tests, 355 assertions. `tools/measure.mjs` verifies installed package, `bun run core` passed with Node excluded from PATH. Historical files matched. During qualification a concurrent CLI read returned 2 with all rules missing. Review if shipped Core JS + declarations grow >20%, median cold CLI or warm v1 context exceeds 2× baseline, or peak warm process RSS grows >50%. No model calls permitted in deterministic checks.
- [x] M32: `tools/{evidence,observe,review,qualify,source}.ts`, [rules](docs/evidence.md). Four integrity tests passed. Real receipt returned `no current run` before qualification.
- [x] M33: `packages/context.ts`, `specification/records.ts`: two production targets, synthetic third, cycle and missing-reference tests passed. CLI integrated in M37.
- [x] M34: `interchange/index.ts`, [KDL 2 grammar and MIT notice](docs/interchange.md). Parser and Node consumer probes passed.
- [x] M35: same adapter. `bun test tests/interchange.test.ts tests/tokens.test.ts` passed 8 tests, 61 assertions. Preview returns data only.
- [x] M36: `tools/contrast.py`, `interchange/evaluate.ts`, [oracle](docs/portable.md). Seven cases per host, 72 assertions, rounded mutant rejected.
- [x] M37: `tests/parity.test.ts`, `tests/mcp.test.ts`, `tests/targets.test.ts`, `tests/evidence.test.ts`: 8 passed, 92 assertions. Both pairs agreed. Review added six pre-open axe observations and rejected duplicate raw DTCG keys. Crash lock recovery remains manual by design (see docs/evidence.md).
- [x] M38: [clean copy qualification](docs/qualification.md). 43 tests, 546 assertions. Two runs matched across 57 observations each. No open technical gate. Stop at M38.

## M21–M30 — 16 Desember 2026

Tarball diekstrak ke konsumen terpisah. Kelima ekspor lulus pada Node, Bun dan TypeScript strict NodeNext setelah perbaikan deklarasi `context` (TS2834). Tes konteks dan MCP diulang: 5 lulus, 66 assertions.

- M21: CLI memakai HTML Solid lengkap. `bun run qualify` lulus 12 tes dan menulis `evidence/solid/results.json`. Sumber demo lama dihapus. HTML Dialog lama dan ZIP menjadi arsip benchmark.
- M22: [benchmark, lisensi dan evaluasi standar](docs/evaluation.md).
- M23–26, M28: `Button` dan `ThemeSwitch` bersama memakai tema Panda. Playground Studio menguji warna dan menawarkan `suggestInk` hitam/putih, mengembalikan fokus dan memperbarui JSON. Cakupan terbatas pada kontrol ini.
- M27: OpenCode standalone memanggil kedua alat MCP baca-saja pada sesi `ses_d8218d73fffeobQaqqkrTKL5cK`. Kontras `#777777` di putih 4,478:1 gagal; Dialog exit 0, tanpa gap. [Panduan](docs/agent.md).
- M29–30: Core lokal `0.4.0-experimental.1`. Frozen install, build, check, ekspor Bun dan Node, checksum dan CLI lulus. `bun test`: 30 tes lulus, 355 assertions setelah pensiun tes frontend lama. Distribusi publik belum disetujui.
- Pengguna melaporkan uji manual tombol rekomendasi warna Studio dengan Orca dan keyboard lulus pada tema terang dan gelap.

## M15–M20 — SolidJS + PandaCSS, 16 Desember 2026

Pilihan lokal: SolidJS untuk kedua demo offline. [Registry TypeScript](https://github.com/dzul-x64/software-engineering-standard/blob/e131352e05229ac6fe1449ef3596ed0d35650d9a/software-selection-standard/registry/typescript/frontend.yaml) masih `unresolved`; Solid kandidat, PandaCSS belum terdaftar.

- M15–16: `tools/solid.ts` memakai Node 26.13.1 dan Vite 8.4.4. `vite-plugin-solid` 2.11.17 mensyaratkan Solid `^1.7.2`; pilih 1.9.21. Panda dev dan preset-base 2.7.0 memakai variabel `resolve()` lewat `panda.config.ts`. Lima dependensi langsung baru berlisensi MIT menurut metadata paket. Lisensi transitif belum ditinjau. `bun audit`: nihil temuan pada 200 paket. Skrip instalasi `@parcel/watcher` tetap diblokir.
- M17–18: `examples/solid/` memakai kembali Dialog, operation dan contrast dari Core. Studio berbagi CSS tata letak lama. Dua build perlu dirawat. Ukuran HTML tanpa kompresi: Dialog 12.251 → 40.583 byte; Studio 12.519 → 42.319 byte. Performa runtime dan pengalaman pengguna belum dibandingkan.
- M19–20: jalankan `bun install --frozen-lockfile`, `bun run build`, `bun run check`, `bun test` (37 lulus, 500 assertions), `bun tools/hosts.mjs`, `node tools/hosts.mjs`, `bun tools/cli.ts check dialog` (exit 0 untuk demo lama). Dari `artifacts/` dan `artifacts/solid/` jalankan `sha256sum -c SHA256SUMS.txt`. Semua lulus. Bukti Chromium, Firefox, WebKit: `evidence/solid/`. Uji otomatis mencakup keyboard, tema, axe, lebar 320 px, teks 200%, JSON offline.
- Uji manual Dialog dan Studio versi Solid dengan Orca dan keyboard: pengguna melaporkan lulus. Browser tidak disebutkan.

## Ringkasan perencanaan — 16 Desember 2026

Demo Dialog dan Studio berjalan offline. Buka `artifacts/index.html` untuk simulasi konfirmasi atau `artifacts/XPRAX_Studio.html` untuk pengujian kontras. Pratinjau: [terang](evidence/studio.png) · [gelap](evidence/studio-dark.png).

Review Studio: pilihan warna bertahan saat berganti tema, perubahan input membatalkan hasil dan unduhan lama, judul menyesuaikan layar sempit. Unduhan JSON cocok dengan hasil di layar. Chromium, Firefox dan WebKit lulus pengujian pada 320 px dengan teks 200%. Axe Chromium tidak menemukan pelanggaran pada kedua tampilan awal.

Verifikasi terbaru: `bun test` 23/23, 215 assertions; frozen install, build, check, impor Bun/Node dan CLI Dialog lulus. Batas saat ini: komponen dasar dalam demo, kontras warna solid, pertukaran konteks JSON manual. Belum ada integrasi model langsung atau pemeriksaan pembaca layar manual khusus Studio.

## M9–M14 — experimental Studio slice

- M9: XPRAX mark and theme tokens in `examples/studio/`. Screenshot: `evidence/studio.png`.
- M10: Native field, buttons, checkbox and disclosure controls.
- M11: Invalid input feedback, reset and theme switching tested offline at 320px.
- M12: `contrast` checks opaque sRGB normal text, including the 4.498:1 boundary.
- M13: Read-only JSON handoff. Chromium download verified. No live model integration tested.
- M14: Offline playground `artifacts/XPRAX_Studio.html`. Chromium, Firefox and WebKit passed. Chromium axe found no violations on default light/dark views. `bun test`: 23 passed, 0 failed, 200 assertions. Build, check, Node and Bun export probes passed.

## Dialog baseline

Audit lanjutan 2026-12-16: docs/context.md. Build context.js SHA256 1ac1d1a0a233f618c5d5f43aa70fe5ff29f1a221d8e9ab8740a9617931bc066a menggantikan build M8. Bun 19/19, 173 assertions; check, build, kedua host dan CLI lulus.
- [x] M0 tooling pass: Linux x86_64 Bun 1.4.5, frozen install, tsc, Biome, Chromium smoke (1 pass after browser install). No Git, existing tests, licenses or RC3 corpus/guide. Canonical qualification blocked. SHA256 XPRAX_AGENT_IMPLEMENTATION_PROTOCOL_BUN_FIRST.md 1fa1bb566b102be452d0e4b89ec863bfec12742d3215d0eef8286abef01b7797; XPRAX_AGENT_PROTOCOL_6_3_ASTRA_LOW.md v0.4 3dc47ef19596c1150001ae2292ce014072eba69715178af3afad712c70b980af. Only development summary (77), separate from 117 historical decisions.
- [x] M1: RC3 supplied after M0. All 31 manifest checks passed. tests/context.test.ts verifies 20 IDs and exact A3/S5 definitions against artifacts/XPRAX-rc3/01_SPECIFICATION.md. See docs/context.md.
- [x] M2 pass subset: tests/tokens.test.ts; text/focus/destructive text ratios light 17.51/8.50/7.44, dark 17.51/10.33/8.71.
- [x] M3: tests/modal.test.ts and tests/example.test.ts passed on Chromium 160.0.8195.19, Firefox 162.0 and WebKit 27.2. Explicit Tab wrapping fixes BODY escape. Firefox launch exceeded 5s; aligned browser timeout with example suite. WebKit uses isolated libraries per README.
- [x] M4: User confirmed visual checks in light and dark modes on 2026-12-16. Keyboard, screen reader and browser zoom reported working before theme toggle addition. Versions and zoom levels unspecified. See evidence/results.json.
- [x] M5 mock pass: tests/operation.test.ts and browser retry; empirical outcomes not tested.
- [x] M6 fixtures pass: tests/analyzer.test.ts, limits docs/analyzer.md.
- [x] M7 scoped workflow: docs/context.md; used retrieved obligations to map evidence/results.json. No corpus comparison.
- [x] M8 engineering checks, experimental (2026-12-16). Frozen install, build, check, Biome specification/themes and Bun/Node 26.13.1 export probes passed. bun test: 19 pass, 0 fail, 170 assertions. Trace: evidence/results.json plus six screenshots, axe on each open modal. SHA256 HTML 0483db52e5ea14b6b8903b4e029a7d3a02865fb27750d70a8cb98668e01c0315; context.js 599db7c9e2ba99d25bd2562afbcc9b0575d4d7f21364d79cbcb0451a90e7eb89. Demo JS 10344 bytes (previous 10181 before toggle); Chromium light click through synchronous layout cold 7.8 ms, ten warm 0.6–1.1 ms. Review any byte growth against feature changes; investigate warm medians outside previous 1–4 ms range across repeated same-host runs. No calibrated performance budget or release approval.
