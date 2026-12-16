import { context } from "../packages/context";

try {
	const [command, target, ...extra] = Bun.argv.slice(2);
	if (
		!["context", "check", "report"].includes(command) ||
		!target ||
		extra.length
	)
		throw Error("Usage: bun tools/cli.ts context|check|report dialog");
	const input = Bun.file(
		new URL("../evidence/solid/results.json", import.meta.url),
	);
	const file = "artifacts/solid/index.html";
	const demo = Bun.file(new URL(`../${file}`, import.meta.url));
	const artifact = (await demo.exists())
		? `${file}:${Bun.SHA256.hash(await demo.bytes(), "hex")}`
		: "";
	const result = context(
		target,
		(await input.exists()) ? await input.json() : [],
		artifact,
	);
	const { exit, gaps, provenance } = result;
	console.log(
		JSON.stringify(
			command === "check"
				? { exit, gaps, provenance, artifact }
				: { ...result, artifact },
			null,
			command === "report" ? 2 : 0,
		),
	);
	process.exitCode = exit;
} catch (error) {
	console.error(String(error));
	process.exitCode = 2;
}
