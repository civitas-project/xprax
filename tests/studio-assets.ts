import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { buildStudio } from "../studio/build";

const repo = resolve(import.meta.dir, "..");
let pending: Promise<string> | undefined;

/**
 * Build the Studio UI once per test process. Both the CLI host test and the
 * browser test share this, so Panda never runs concurrently for the same
 * styled-system. Generation is skipped when `bun run check` already produced it.
 */
export function studioAssets(): Promise<string> {
	if (!pending)
		pending = (async () => {
			const outDir = mkdtempSync(join(tmpdir(), "xprax-studio-assets-"));
			process.on("exit", () =>
				rmSync(outDir, { recursive: true, force: true }),
			);
			await buildStudio({
				outDir,
				generate: !existsSync(join(repo, "styled-system", "styles.css")),
			});
			return outDir;
		})();
	return pending;
}
