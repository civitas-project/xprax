import { spawnSync } from "node:child_process";
import { closeSync, openSync } from "node:fs";

export function lockDirectory(dir: string) {
	const fd = openSync(dir, "r");
	try {
		// The inherited descriptor shares its lock with this process until close or exit.
		const result = spawnSync("flock", ["-n", "3"], {
			stdio: ["ignore", "inherit", "inherit", fd],
		});
		if (result.error) throw result.error;
		if (result.status !== 0) throw Error("Cannot acquire directory lock");
		return () => closeSync(fd);
	} catch (error) {
		closeSync(fd);
		throw error;
	}
}
