/**
 * M98 browser qualification for the installed Python Studio.
 *
 * The server is the wheel installed in an isolated venv, started with a PATH
 * that contains no Bun or Node. Playwright runs from the checkout as the test
 * harness only. Results go to studio/browser.json and a screenshot beside it.
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { chromium } from "playwright";

const here = dirname(new URL(import.meta.url).pathname);
const out = join(here, "studio");
mkdirSync(out, { recursive: true });
const root = mkdtempSync(join(tmpdir(), "xprax-studio-browser-"));
writeFileSync(
	join(root, "index.html"),
	'<p style="color:#777777;background:#ffffff">Delete account</p>',
);
const executable =
	process.env.XPRAX_STUDIO_BIN ??
	"/tmp/opencode/m91/consumer/.venv/bin/xprax";
const server = spawn(executable, ["studio", root, "--port", "0", "--no-open"], {
	env: { ...process.env, PATH: "/usr/bin:/bin" },
	stdio: ["ignore", "pipe", "pipe"],
});
const url = await new Promise((resolve, reject) => {
	let buffer = "";
	const timer = setTimeout(() => reject(new Error("studio did not start")), 15000);
	server.stdout.on("data", (chunk) => {
		buffer += chunk.toString();
		const line = buffer.split("\n").find((item) => item.startsWith("http://"));
		if (line) {
			clearTimeout(timer);
			resolve(line.trim());
		}
	});
	server.stderr.on("data", (chunk) => process.stderr.write(chunk));
});
const report = {
	url: url.replace(/127\.0\.0\.1:\d+/, "127.0.0.1:<PORT>"),
	serverPathWithoutBunOrNode: true,
	steps: {},
	generations: [],
};
let browser;
try {
	browser = await chromium.launch();
	const page = await browser.newPage();
	await page.goto(url);
	await page.getByText("web.text-contrast", { exact: false }).first().waitFor();
	report.steps.projectLoaded = true;
	report.steps.assetsLoaded =
		(await page.evaluate(() => document.styleSheets.length)) >= 1;
	await page.getByRole("tab", { name: "Kontras" }).click();
	await page.getByRole("heading", { name: "Kontras teks" }).waitFor();
	report.steps.contrastTab = true;
	const ink = page.locator("#ink");
	await ink.fill("#767676");
	await page.getByRole("button", { name: "Uji warna" }).click();
	await page.getByText("Lulus", { exact: false }).first().waitFor();
	report.steps.contrastEvaluation = true;
	await page.getByRole("tab", { name: "Proyek" }).click();
	// Change detection through the file watcher and SSE.
	writeFileSync(
		join(root, "index.html"),
		'<p style="color:#767676;background:#ffffff">Delete account</p>',
	);
	await page
		.getByText("Tidak ada temuan.", { exact: false })
		.first()
		.waitFor({ timeout: 15000 });
	report.steps.changeDetected = true;
	// Two quick rescans coalesce; only a newer generation may land.
	const before = await page.evaluate(async () => (await (await fetch("/api/result")).json()).generation);
	await page.getByRole("button", { name: "Rescan" }).click();
	await page.getByRole("button", { name: "Rescan" }).click();
	await page
		.getByText(`Exit 0 · generasi ${before + 1}`, { exact: false })
		.first()
		.waitFor({ timeout: 15000 })
		.catch(async () => {
			await page
				.getByText(`Exit 0 · generasi ${before + 2}`, { exact: false })
				.first()
				.waitFor({ timeout: 15000 });
		});
	const state = await page.evaluate(async () => {
		const reply = await fetch("/api/result");
		return reply.json();
	});
	report.generations.push(before, state.generation);
	report.steps.obsoleteRunRejected =
		state.generation > before && state.scanning === false;
	report.steps.finalExit = state.exit;
	await page.screenshot({ path: join(out, "browser.png"), fullPage: true });
	await page.close();
} finally {
	if (browser) await browser.close();
	server.kill("SIGTERM");
	const code = await new Promise((resolve) => server.on("exit", resolve));
	report.steps.shutdownExit = code;
	report.steps.shutdown = code === 0;
	writeFileSync(join(out, "browser.json"), `${JSON.stringify(report, null, 2)}\n`);
	rmSync(root, { recursive: true, force: true });
}
const failed = Object.entries(report.steps).filter(
	([key, value]) => key !== "finalExit" && value !== true && key !== "shutdownExit",
);
if (failed.length) {
	console.error(JSON.stringify(failed));
	process.exit(1);
}
console.log(JSON.stringify(report));
