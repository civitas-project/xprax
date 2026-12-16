import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
export async function dialogSource() {
	const root = new URL("../", import.meta.url);
	const names = [
		"package.json",
		"bun.lock",
		"tsconfig.json",
		"panda.config.ts",
		"tools/source.ts",
		"tools/solid.ts",
	];
	for (const dir of ["packages", "themes", "examples/solid"]) {
		for (const file of await readdir(new URL(`${dir}/`, root)))
			names.push(`${dir}/${file}`);
	}
	const digest = createHash("sha256");
	for (const file of names.sort())
		digest
			.update(file)
			.update("\0")
			.update(
				createHash("sha256")
					.update(await readFile(new URL(file, root)))
					.digest(),
			);
	return digest.digest("hex");
}
