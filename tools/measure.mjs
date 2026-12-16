import {
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { cpus, release, tmpdir } from "node:os";
import { resolve } from "node:path";
import { engines, launch } from "../tests/browsers.ts";

using cleanup = new DisposableStack();
const consumer = cleanup.adopt(
	mkdtempSync(`${tmpdir()}/xprax-consumer-`),
	(path) => rmSync(path, { recursive: true, force: true }),
);
function run(cmd, cwd = process.cwd()) {
	const p = Bun.spawnSync(cmd, { cwd });
	if (p.exitCode !== 0)
		throw Error(`${cmd.join(" ")}: ${p.stdout} ${p.stderr}`);
	return p.stdout.toString().trim();
}
run(["bun", "pm", "pack", "--destination", consumer, "--quiet"]);
const pack = readdirSync(consumer).find((f) => f.endsWith(".tgz"));
writeFileSync(`${consumer}/package.json`, '{"private":true,"type":"module"}');
run(["bun", "add", `${consumer}/${pack}`, "--ignore-scripts"], consumer);
writeFileSync(
	`${consumer}/check.mts`,
	`import {contrast} from 'xprax/analyzer';
import {mount} from 'xprax/dialog'; import {resolve} from 'xprax/tokens';
import {context} from 'xprax/context'; import {operation} from 'xprax/operation';
const op=operation();op.start()?.(true);
if(op.state!=='succeeded'||typeof mount!=='function'||!resolve(${readFileSync("themes/light.json")}).includes('--surface:')||context('dialog',[]).exit!==2||contrast('#777777','#ffffff').pass)throw Error('contract');
console.log('OK');`,
);
const probes = ["bun", "node"].map((host) =>
	run([host, "check.mts"], consumer),
);
run(
	[
		resolve("node_modules/.bin/tsc"),
		"--ignoreConfig",
		"--strict",
		"--noEmit",
		"--module",
		"NodeNext",
		"--target",
		"es2023",
		"check.mts",
	],
	consumer,
);
const browsers = {};
for (const e of engines) {
	const b = await launch(e);
	browsers[e.name()] = b.version();
	await b.close();
}
const samples = Array.from({ length: 5 }, () => {
	const start = performance.now();
	const check = run(["bun", "tools/cli.ts", "check", "dialog"]);
	const coldMs = performance.now() - start;
	if (JSON.parse(check).exit !== 0) throw Error("check");
	const warm = run([
		"bun",
		"-e",
		`import {context} from 'xprax/context';const rows=await Bun.file('evidence/solid/results.json').json();const fn=()=>{if(context('dialog',rows).exit!==0)throw Error('context')};fn();const start=performance.now();for(let i=0;i<1000;i++)fn();console.log(JSON.stringify({warmMs:(performance.now()-start)/1000,peakKiB:process.resourceUsage().maxRSS}))`,
	]);
	return { coldMs, ...JSON.parse(warm) };
});
const bytes = readdirSync("dist", { recursive: true })
	.filter((f) => f.endsWith(".js") || /^packages\/.*\.d\.ts$/.test(f))
	.reduce((n, f) => n + statSync(`dist/${f}`).size, 0);
console.log(
	JSON.stringify(
		{
			os: release(),
			cpu: cpus()[0].model,
			bun: Bun.version,
			node: run(["node", "-v"]),
			ts: run(["bun", "tsc", "-v"]),
			browsers,
			lock: Bun.SHA256.hash(readFileSync("bun.lock"), "hex"),
			probes,
			strictNodeNext: true,
			bytes,
			samples,
		},
		null,
		2,
	),
);
