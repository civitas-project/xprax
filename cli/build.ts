import { chmodSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { buildStudio } from "../studio/build";

const here = import.meta.dir;
const root = join(here, "..");
const out = join(here, "dist");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const build = Bun.spawnSync(
	[
		"bun",
		"build",
		join(here, "src/main.ts"),
		"--target",
		"bun",
		"--minify-syntax",
		"--minify-whitespace",
		"--outfile",
		join(out, "xprax.js"),
	],
	{ cwd: root, stdout: "inherit", stderr: "inherit" },
);
if (build.exitCode !== 0) process.exit(build.exitCode);
const file = join(out, "xprax.js");
const text = await Bun.file(file).text();
if (!text.startsWith("#!"))
	await Bun.write(file, `#!/usr/bin/env bun\n${text}`);
chmodSync(file, 0o755);
await buildStudio({ outDir: join(out, "assets") });
console.log(`built ${file}`);
