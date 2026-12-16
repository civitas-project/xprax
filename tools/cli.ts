import { evaluatePair } from "../packages/analyzer";
import { context } from "../packages/context";
import { reviewDialog } from "./review";

async function review(target: string, path?: string) {
	if (target === "confirmation" && !path)
		return (await import("./confirmation")).reviewConfirmation();
	if (target === "dialog" && !path) return reviewDialog();
	if (target !== "text-contrast")
		throw Error("unknown target or unexpected argument");
	if (!path)
		return {
			...context(target, []),
			diagnostic: "missing fixture",
			artifact: "",
		};
	const evaluation = evaluatePair(await Bun.file(path).json());
	const artifact = `sha256:${Bun.SHA256.hash(evaluation.input, "hex")}`;
	const status = evaluation.verdict;
	const row = {
		version: "1",
		requirementId: evaluation.rule,
		scenario: "normal",
		environment: `Bun ${Bun.version}`,
		artifact,
		status,
		outcome: String(evaluation.observed),
		provenance: "WCAG 2.2 SC 1.4.3",
	};
	return {
		...context(target, [row], artifact),
		evaluation,
		artifact,
		diagnostic: evaluation.diagnostic,
	};
}
try {
	const [command, target, path, ...extra] = Bun.argv.slice(2);
	if (!["context", "check", "report"].includes(command) || extra.length)
		throw Error("invalid arguments");
	const result = await review(target, path);
	const { exit, gaps, diagnostic } = result;
	const provenance = "provenance" in result ? result.provenance : undefined;
	const artifact = "artifact" in result ? result.artifact : undefined;
	console.log(
		JSON.stringify(
			command === "check" && target === "dialog"
				? { exit, gaps, provenance, artifact, diagnostic }
				: result,
			null,
			command === "report" ? 2 : 0,
		),
	);
	process.exitCode = exit;
} catch (error) {
	console.error(
		JSON.stringify({
			exit: 2,
			diagnostic:
				error instanceof Error && error.message.startsWith("unknown target")
					? "unknown target"
					: "invalid input",
		}),
	);
	process.exitCode = 2;
}
