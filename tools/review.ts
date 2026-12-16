import { rules } from "../specification/records";
import { gap, latest } from "./evidence";
import { dialogSource } from "./source";

export const root = `${import.meta.dir}/../evidence/current`;
const file = "artifacts/solid/index.html";
const local = (path: string) => Bun.file(`${import.meta.dir}/../${path}`);
const hash = async (path: string) =>
	Bun.SHA256.hash(await local(path).bytes(), "hex");
export async function snapshot() {
	let artifact = "";
	try {
		const digest = await hash(file);
		artifact = `${file}:${digest}`;
		const receipt = await local("artifacts/solid/build.json").json();
		const source = await dialogSource();
		if (receipt?.source !== source || receipt?.artifact !== digest)
			return gap(artifact, "stale build");
		const files = [
			"tests/example.test.ts",
			"tests/solid.test.ts",
			"tests/operation.test.ts",
			"tests/browsers.ts",
			"packages/operation.ts",
			"packages/context.ts",
			"specification/records.ts",
			"tools/observe.ts",
			"tools/evidence.ts",
			"tools/lock.ts",
			"tools/qualify.ts",
			"tools/review.ts",
			"tools/source.ts",
			"bun.lock",
			"node_modules/axe-core/axe.min.js",
			"artifacts/solid/XPRAX_Studio.html",
		];
		const checker = Bun.SHA256.hash(
			JSON.stringify([
				Bun.version,
				process.platform,
				process.arch,
				...(await Promise.all(files.map(hash))),
			]),
			"hex",
		);
		return { artifact, source, checker, rules: JSON.stringify(rules) };
	} catch (error) {
		return gap(
			artifact,
			error instanceof SyntaxError
				? "invalid build receipt"
				: "unavailable prerequisite",
		);
	}
}
export async function reviewDialog() {
	const inputs = await snapshot();
	return "diagnostic" in inputs ? inputs : latest(root, inputs);
}
