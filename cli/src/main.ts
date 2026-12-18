#!/usr/bin/env bun
import { resolve } from "node:path";
import { version } from "../package.json";
import { checkProject } from "./app";
import { configFile, readConfig, UsageError, writeConfig } from "./discover";
import { fixProject, planDiff } from "./fix";
import { explain, explainText } from "./inspect";
import { startMcp } from "./mcp";
import { writer } from "./ndjson";
import { defaultRegistry } from "./registry";
import { human } from "./report";
import { startStudio } from "./studio";

export type Io = {
	stdout: (text: string) => void;
	stderr: (text: string) => void;
	isTTY: boolean;
	cwd: string;
	onServer?: (server: { stop: () => Promise<void> }) => void;
};

const help = `xprax ${version}

Usage: xprax <command> [path] [options]

Commands:
  check [path]     Check a project and print findings
  inspect <ref>    Explain one finding (rule, location, cause, gaps, verification)
  fix [path]       Preview a guarded repair (--apply writes it)
  studio [path]    Serve the local Studio on loopback (--port, --no-open)
  mcp [path]       Read-only MCP stdio server for the project
  init [path]      Store project choices in ${configFile}
  capabilities     Print commands, adapters and formats
  help             Show this help

Options:
  --target <id>    Select one discovered project
  --format <name>  human, json or ndjson (default: human on a TTY, json when piped)
  --low-resource   Bound concurrency for small machines

Exit codes: 0 pass, 1 verified finding, 2 invalid input or incomplete coverage.`;

function flag(args: string[], name: string) {
	const index = args.indexOf(name);
	return index < 0 ? undefined : args[index + 1];
}
function plain(args: string[], valued: string[]) {
	const out: string[] = [];
	for (let index = 0; index < args.length; index++) {
		if (valued.includes(args[index])) {
			index++;
			continue;
		}
		if (args[index].startsWith("--")) continue;
		out.push(args[index]);
	}
	return out;
}

function capabilities() {
	return {
		schemaVersion: "1",
		name: "xprax",
		version,
		commands: [
			{
				name: "check",
				summary: "Check a project",
				formats: ["human", "json", "ndjson"],
			},
			{ name: "studio", summary: "Serve the local Studio on loopback" },
			{ name: "mcp", summary: "Serve read-only MCP on stdio" },
			{ name: "inspect", summary: "Explain one finding" },
			{ name: "fix", summary: "Preview or apply a guarded repair" },
			{ name: "init", summary: `Write ${configFile}` },
			{ name: "capabilities", summary: "Print this document" },
		],
		adapters: defaultRegistry().list(),
		exits: {
			0: "applicable checks passed",
			1: "verified finding",
			2: "invalid invocation, unsupported target or incomplete evidence",
		},
	};
}

export async function run(argv: string[], io: Io): Promise<number> {
	try {
		const [command = "help", ...rest] = argv;
		if (command === "help" || command === "--help" || command === "-h") {
			io.stdout(help);
			return 0;
		}
		if (command === "--version" || command === "-v") {
			io.stdout(version);
			return 0;
		}
		if (command === "capabilities") {
			io.stdout(JSON.stringify(capabilities(), null, 2));
			return 0;
		}
		if (command === "init") {
			const path = plain(rest, ["--target", "--exclude"])[0] ?? ".";
			const root = resolve(io.cwd, path);
			readConfig(root);
			const targets = flag(rest, "--target")?.split(",").filter(Boolean);
			if (targets?.some((value) => value !== "web" && value !== "flutter"))
				throw new UsageError("--target accepts web or flutter");
			const exclude = flag(rest, "--exclude")?.split(",").filter(Boolean);
			const result = writeConfig(root, {
				schemaVersion: 1,
				...(targets?.length
					? { targets: targets as ("web" | "flutter")[] }
					: {}),
				...(exclude?.length ? { exclude } : {}),
			});
			io.stdout(
				result.written
					? `wrote ${result.file}`
					: `${result.file} already exists; left unchanged`,
			);
			return 0;
		}
		if (command === "studio") {
			const path = plain(rest, ["--port"])[0] ?? ".";
			const port = flag(rest, "--port");
			const parsed = port === undefined ? 0 : Number(port);
			if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535)
				throw new UsageError("--port must be an integer from 0 to 65535");
			const studio = await startStudio({
				root: resolve(io.cwd, path),
				port: parsed,
				open: !rest.includes("--no-open"),
			});
			io.onServer?.(studio);
			io.stdout(studio.url);
			return 0;
		}
		if (command === "mcp") {
			const path = plain(rest, [])[0] ?? ".";
			await startMcp({ root: resolve(io.cwd, path) });
			return 0;
		}
		if (command === "inspect") {
			const [reference, ...paths] = plain(rest, ["--format"]);
			if (!reference) throw new UsageError("inspect needs a finding reference");
			const path = paths[0] ?? ".";
			const result = await checkProject({
				root: resolve(io.cwd, path),
				target: flag(rest, "--target"),
			});
			const explanation = explain(result, reference);
			if (!explanation) throw new UsageError(`No finding matches ${reference}`);
			if ("ambiguous" in explanation)
				throw new UsageError(
					`Ambiguous reference ${reference}: ${explanation.ambiguous.join(", ")}`,
				);
			const format = flag(rest, "--format") ?? (io.isTTY ? "human" : "json");
			io.stdout(
				format === "json"
					? JSON.stringify(explanation, null, 2)
					: explainText(explanation),
			);
			return 0;
		}
		if (command === "fix") {
			const path = plain(rest, ["--format"])[0] ?? ".";
			const outcome = await fixProject({
				root: resolve(io.cwd, path),
				apply: rest.includes("--apply"),
			});
			const summary = {
				mode: outcome.mode,
				exit: outcome.exit,
				plans: outcome.plans.map(
					({ finding, display, line, before, after }) => ({
						finding,
						file: display,
						line,
						before,
						after,
					}),
				),
				refused: outcome.refused,
				applied: outcome.applied,
				remaining: {
					exit: outcome.result.exit,
					findings: outcome.result.findings.map((finding) => finding.id),
					gaps: outcome.result.gaps.length,
				},
			};
			const format = flag(rest, "--format") ?? (io.isTTY ? "human" : "json");
			if (format === "json") io.stdout(JSON.stringify(summary, null, 2));
			else {
				const lines = outcome.plans.map(planDiff);
				for (const refusal of outcome.refused)
					lines.push(`refused ${refusal.finding}: ${refusal.reason}`);
				for (const entry of outcome.applied)
					lines.push(
						`${entry.applied ? "applied" : "not applied"} ${entry.finding}${entry.reason ? `: ${entry.reason}` : ""}`,
					);
				lines.push(
					`${summary.plans.length} planned, ${summary.refused.length} refused, ${summary.remaining.findings.length} finding(s) remain, exit ${summary.exit}`,
				);
				io.stdout(lines.join("\n"));
			}
			return outcome.exit;
		}
		if (command === "check") {
			const path = plain(rest, ["--target", "--format"])[0] ?? ".";
			const format = flag(rest, "--format") ?? (io.isTTY ? "human" : "json");
			if (!["human", "json", "ndjson"].includes(format))
				throw new UsageError(`Unknown format: ${format}`);
			const runId = `run-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
			const stream = format === "ndjson" ? writer(runId, io.stdout) : undefined;
			const result = await checkProject({
				root: resolve(io.cwd, path),
				target: flag(rest, "--target"),
				lowResource: rest.includes("--low-resource"),
				runId,
				emit: stream ? (event) => stream.event(event) : undefined,
			});
			if (stream) {
				stream.finish(result);
				return result.exit;
			}
			io.stdout(
				format === "json" ? JSON.stringify(result, null, 2) : human(result),
			);
			return result.exit;
		}
		throw new UsageError(`Unknown command: ${command}`);
	} catch (error) {
		io.stderr(
			JSON.stringify({
				exit: 2,
				diagnostic:
					error instanceof UsageError ? error.message : "invalid input",
				...(error instanceof UsageError
					? {}
					: {
							detail: error instanceof Error ? error.message : String(error),
						}),
			}),
		);
		return 2;
	}
}

if (import.meta.main) {
	const code = await run(Bun.argv.slice(2), {
		stdout: (text) => console.log(text),
		stderr: (text) => console.error(text),
		isTTY: Boolean(process.stdout.isTTY),
		cwd: process.cwd(),
		onServer: (server) => {
			for (const signal of ["SIGINT", "SIGTERM"] as const)
				process.on(signal, () => {
					void server.stop().then(() => process.exit(0));
				});
		},
	});
	process.exitCode = code;
}
