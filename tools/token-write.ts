import {
	lstatSync,
	readFileSync,
	realpathSync,
	renameSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { approve, preview } from "../interchange/index";
import { lockDirectory } from "./lock";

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
	const read = (path: string) => readFileSync(path, "utf8");
	const plan = await preview(authority, read(src), read(dst), baseDtcg);
	return {
		output: plan.output,
		async commit() {
			const releases: (() => void)[] = [];
			const temp = join(dirname(dst), `.xprax-${crypto.randomUUID()}`);
			let staged = false;
			try {
				for (const dir of [...new Set([dirname(src), dirname(dst)])].sort())
					releases.push(lockDirectory(dir));
				const stat = lstatSync(dst);
				if (!stat.isFile()) throw Error("Destination changed");
				const original = read(src),
					previous = read(dst);
				const output = await approve(plan, original, previous);
				writeFileSync(temp, output, {
					flag: "wx",
					mode: stat.mode & 0o777,
					flush: true,
				});
				staged = true;
				if (read(src) !== original || read(dst) !== previous)
					throw Error("stale preview");
				renameSync(temp, dst);
				staged = false;
			} finally {
				for (const release of releases) release();
				if (staged) unlinkSync(temp);
			}
		},
	};
}
