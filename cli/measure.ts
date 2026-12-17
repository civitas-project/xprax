import {
	mkdirSync,
	mkdtempSync,
	readdirSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { cpus, release } from "node:os";
import { join } from "node:path";
import { checkProject } from "./src/app";
import { createSession } from "./src/session";

const repeats = Number(process.env.XPRAX_MEASURE_REPEATS ?? 5);
const dir = mkdtempSync(join(process.env.TMPDIR ?? "/tmp", "xprax-measure-"));
const cli = join(import.meta.dir, "dist/xprax.js");
const samples: Record<string, number[]> = {
	coldStartMs: [],
	firstFindingMs: [],
	totalCheckMs: [],
	incrementalRerunMs: [],
	peakRssKiB: [],
	cpuMs: [],
};
const fixture = join(dir, "fixture");
mkdirSync(fixture, { recursive: true });
let files = 0;
let bytes = 0;
for (let index = 0; index < 40; index++) {
	const rows = Array.from(
		{ length: 10 },
		(_, row) =>
			`<p style="color:${row % 2 ? "#777777" : "#767676"};background:#ffffff">row ${row}</p>`,
	).join("\n");
	writeFileSync(join(fixture, `page-${index}.html`), rows);
	files++;
	bytes += statSync(join(fixture, `page-${index}.html`)).size;
}
function median(values: number[]) {
	const sorted = [...values].sort((a, b) => a - b);
	return sorted[Math.floor(sorted.length / 2)];
}

try {
	if (!Bun.file(cli).size)
		throw Error(`Build the CLI first: bun cli/build.ts (${cli})`);
	for (let index = 0; index < repeats; index++) {
		const start = performance.now();
		const version = Bun.spawnSync([process.execPath, cli, "--version"]);
		if (version.exitCode !== 0) throw Error("CLI version probe failed");
		samples.coldStartMs.push(performance.now() - start);
	}
	for (let index = 0; index < repeats; index++) {
		const start = performance.now();
		const child = Bun.spawn(
			[process.execPath, cli, "check", fixture, "--format", "ndjson"],
			{ stdout: "pipe", stderr: "pipe" },
		);
		let firstFinding: number | undefined;
		const decoder = new TextDecoder();
		let buffer = "";
		for await (const chunk of child.stdout) {
			buffer += decoder.decode(chunk);
			const lines = buffer.split("\n");
			buffer = lines.pop() ?? "";
			for (const line of lines)
				if (line.includes('"type":"finding"') && firstFinding === undefined)
					firstFinding = performance.now() - start;
		}
		if ((await child.exited) !== 1)
			throw Error("Expected one exit for findings");
		samples.firstFindingMs.push(firstFinding ?? Number.NaN);
		samples.totalCheckMs.push(performance.now() - start);
	}
	const session = createSession();
	await checkProject({ root: fixture, session });
	for (let index = 0; index < repeats; index++) {
		const cpu = process.cpuUsage();
		const start = performance.now();
		const result = await checkProject({ root: fixture, session });
		samples.incrementalRerunMs.push(performance.now() - start);
		const used = process.cpuUsage(cpu);
		samples.cpuMs.push((used.user + used.system) / 1000);
		if (result.exit !== 1) throw Error("Expected one exit for findings");
	}
	samples.peakRssKiB.push(process.resourceUsage().maxRSS);
	console.log(
		JSON.stringify(
			{
				method:
					"Cold start: spawn the built CLI for --version. First finding and total: spawn check --format ndjson and timestamp the first finding line. Incremental: warm in-process rerun with the session cache. CPU: process.cpuUsage around the warm runs. Peak RSS: process.resourceUsage().maxRSS.",
				hardware: {
					cpu: cpus()[0]?.model ?? "unknown",
					cores: cpus().length,
					os: release(),
					arch: process.arch,
				},
				runtime: {
					bun: Bun.version,
					node: Bun.spawnSync(["node", "-v"]).stdout.toString().trim(),
				},
				fixture: {
					files,
					bytes,
					textNodes: files * 10,
					repeats,
				},
				repeats,
				medians: Object.fromEntries(
					Object.entries(samples).map(([key, values]) => [key, median(values)]),
				),
				raw: samples,
				unsupported: {
					browserLayout:
						"Not measured: static source analysis has no browser rendering stage.",
					fieldWebVitals: "Not measured: no real-user data.",
				},
			},
			null,
			2,
		),
	);
} finally {
	rmSync(dir, { recursive: true, force: true });
}
void readdirSync;
