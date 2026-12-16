import { spawnSync } from "node:child_process";
import {
	closeSync,
	openSync,
	renameSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";

export function lockDirectory(dir: string) {
	using scope = new DisposableStack();
	const fd = scope.adopt(openSync(dir, "r"), closeSync);
	// The inherited descriptor shares its lock with this process until close or exit.
	const result = spawnSync("flock", ["-n", "3"], {
		stdio: ["ignore", "inherit", "inherit", fd],
	});
	if (result.error) throw result.error;
	if (result.status !== 0) throw Error("Cannot acquire directory lock");
	const owner = scope.move();
	return () => owner.dispose();
}

export function replaceFile(
	temp: string,
	destination: string,
	data: string,
	mode?: number,
	validate?: () => void,
) {
	using scope = new DisposableStack();
	let staged = false;
	scope.defer(() => {
		if (staged) unlinkSync(temp);
	});
	{
		using file = new DisposableStack();
		const fd = file.adopt(openSync(temp, "wx", mode), closeSync);
		staged = true;
		writeFileSync(fd, data, { flush: true });
	}
	validate?.();
	renameSync(temp, destination);
	staged = false;
}
