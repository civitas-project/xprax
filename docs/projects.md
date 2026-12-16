# Offline Studio projects

Open `artifacts/solid/XPRAX_Studio.html`. Edit the text color and theme. Expand **Proyek lokal**, enter a name and press Enter to save. **Simpan** replaces the single `xprax.studio.v1` localStorage slot. After reloading, use **Buka simpanan** to replace the draft. There is no autosave.

Storage for `file:` URLs varies by browser and path. Before moving the file or clearing browser data, use **Buat cadangan** and copy the selected JSON into a local file. Paste it into **Cadangan JSON** and choose **Buka cadangan** to restore the draft. Save explicitly to replace the local slot. Invalid backups leave the draft unchanged.

Version 1 accepts up to 2048 UTF-16 units and exactly these fields:

```json
{"version":1,"name":"Atlas","dark":true,"text":"#123456"}
```

Names are trimmed single-line strings of 1–80 UTF-16 units. `text` is opaque `#RRGGBB` or `null` to follow theme defaults. Studio recomputes results. The read-only agent JSON download is a separate format.
