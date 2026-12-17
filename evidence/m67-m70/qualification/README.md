# Qualification evidence manifest

Snapshot dari `evidence/current/` pada 2026-12-17. `evidence/current/` di-ignore git, jadi salinan ini adalah arsipnya. Hanya `run.json`, `events.jsonl` dan `inputs.json` yang merupakan output qualification M69; sisanya adalah input pemeriksaan lain yang disalin agar dapat diputar ulang.

| File | Asal | Status | Cara membuat ulang |
|---|---|---|---|
| `run.json` | `evidence/current/10/run.json` | Envelope qualification M69 run 10: target dialog, 57 baris, `code` 0 | `bun run qualify` |
| `events.jsonl` | `evidence/current/10/events.jsonl` | Observasi run 10 | idem |
| `inputs.json` | `evidence/current/10/inputs.json` | Input yang diikat ke run 10 | idem |
| `chromium.json` | `evidence/current/atlas/chromium.json` | Trace konfirmasi host Chromium (M74) | `ATLAS_RUN=<run> bun test tests/atlas.test.ts` |
| `firefox.json` | `evidence/current/atlas/firefox.json` | Trace konfirmasi host Firefox (M74) | idem |
| `webkit.json` | `evidence/current/atlas/webkit.json` | Trace konfirmasi host WebKit (M74) | idem |
| `flutter.json` | `evidence/current/atlas/flutter.json` | Trace konfirmasi host widget test Flutter (M75) | `flutter test` di `adapters/flutter` |
| `repairs.json` | `evidence/current/atlas/repairs.json` | Analisis repair CONF-03 (M77) | `ATLAS_RUN=<run> bun test tests/repair.test.ts` |
| `portable.json` | `evidence/current/portable.json` | Perbandingan evaluator portable (M72) | `PORTABLE_EVIDENCE=1 bun test tests/portable.test.ts` |

## Replay confirmation

```sh
mkdir -p evidence/current/atlas
cp evidence/m67-m70/qualification/{chromium,firefox,webkit,flutter}.json evidence/current/atlas/
unset ATLAS_RUN
bun tools/cli.ts check confirmation
```

Expected: exit `0`, `gaps` kosong, dan keempat host `pass`.

## Batas

File atlas, portable dan repairs adalah snapshot historis dari pemeriksaan M72, M74, M75 dan M77, bukan keluaran M69. Mereka disimpan terpisah dari run 10 dan tidak mengubah status qualification.
