/**
 * M98 maintainer HMR check: Vite dev server, HMR client, transformed modules
 * and a real browser applying a live source edit (the file is restored).
 */
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { chromium } from "playwright";

const here = dirname(new URL(import.meta.url).pathname);
const repository = join(here, "..", "..");
const project = mkdtempSync(join(tmpdir(), "xprax-hmr-project-"));
writeFileSync(
	join(project, "index.html"),
	'<p style="color:#777777;background:#ffffff">Delete account</p>',
);
const source = join(repository, "studio", "src", "project.tsx");
const original = readFileSync(source, "utf8");
const server = spawn(
	"bun",
	["tools/studio.ts", project, "--port", "0", "--no-open"],
	{ cwd: repository, stdio: ["ignore", "pipe", "pipe"] },
);
const report = { steps: {}, url: undefined };
let browser;
try {
	const url = await new Promise((resolve, reject) => {
		let buffer = "";
		const timer = setTimeout(
			() => reject(new Error("vite did not start\n" + buffer)),
			90000,
		);
		server.stdout.on("data", (chunk) => {
			buffer += chunk.toString();
			const line = buffer.split("\n").find((item) => item.startsWith("http://"));
			if (line) {
				clearTimeout(timer);
				resolve(line.trim());
			}
		});
		server.stderr.on("data", (chunk) => (buffer += chunk.toString()));
	});
	report.url = url.replace(/127\.0\.0\.1:\d+/, "127.0.0.1:<PORT>");
	const page = await fetch(url);
	const html = await page.text();
	report.steps.viteClientReferenced = html.includes("/@vite/client");
	const client = await (await fetch(new URL("/@vite/client", url))).text();
	report.steps.hmrSocketClient = client.includes("WebSocket");
	const module = await (
		await fetch(new URL("/src/main.tsx", url))
	).text();
	report.steps.moduleTransformed = module.includes("import");
	const api = await (await fetch(new URL("/api/result", url))).json();
	report.steps.apiScoped = api.exit === 1 && api.findings.length === 1;
	browser = await chromium.launch();
	const tab = await browser.newPage();
	await tab.goto(url);
	await tab.getByText("XPRAX Studio", { exact: false }).first().waitFor();
	writeFileSync(source, original.replace("<h1>Proyek</h1>", "<h1>Proyek HMR</h1>"));
	await tab
		.getByRole("heading", { name: "Proyek HMR" })
		.waitFor({ timeout: 30000 });
	report.steps.liveHmrApplied = true;
	await tab.close();
} finally {
	if (browser) await browser.close();
	writeFileSync(source, original);
	server.kill("SIGTERM");
	report.steps.sourceRestored = readFileSync(source, "utf8") === original;
	rmSync(project, { recursive: true, force: true });
}
const failed = Object.entries(report.steps).filter(([, value]) => value !== true);
console.log(JSON.stringify(report));
if (failed.length) {
	console.error(JSON.stringify(failed));
	process.exit(1);
}
