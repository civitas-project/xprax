import { join } from "node:path";

/** Regenerate the Panda styled-system used by the Studio UI. */
export function generateStyles(root: string) {
	for (const args of [
		["codegen"],
		["cssgen", "-o", "styled-system/styles.css"],
	]) {
		const result = Bun.spawnSync(
			[join(root, "node_modules", ".bin", "panda"), ...args],
			{ cwd: root },
		);
		if (result.exitCode !== 0)
			throw Error(
				`panda ${args.join(" ")} failed: ${result.stderr.toString()}`,
			);
	}
}
