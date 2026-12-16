import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { approve, preview } from "../interchange/index";
import { lockDirectory, replaceFile } from "./lock";

export async function prepare(
	authority: "kdl" | "dtcg",
	source: string,
	destination: string,
	baseDtcg: string,
) {
	const src = realpathSync(source);
	const dst = realpathSync(destination);
	if (src === dst || !lstatSync(destination).isFile())
		throw Error("Expected separate regular destination");
	const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
	const read = (path: string) => decoder.decode(readFileSync(path));
	function checkPaths() {
		if (
			realpathSync(source) !== src ||
			realpathSync(destination) !== dst ||
			!lstatSync(destination).isFile()
		)
			throw Error("stale preview");
	}
	const plan = await preview(authority, read(src), read(dst), baseDtcg);
	return {
		output: plan.output,
		async commit() {
			using locks = new DisposableStack();
			const temp = join(dirname(dst), `.xprax-${crypto.randomUUID()}`);
			for (const dir of [...new Set([dirname(src), dirname(dst)])].sort())
				locks.defer(lockDirectory(dir));
			checkPaths();
			const stat = lstatSync(dst);
			if (!stat.isFile()) throw Error("Destination changed");
			const original = read(src),
				previous = read(dst);
			const output = await approve(plan, original, previous);
			replaceFile(temp, dst, output, stat.mode & 0o777, () => {
				checkPaths();
				if (read(src) !== original || read(dst) !== previous)
					throw Error("stale preview");
			});
		},
	};
}
