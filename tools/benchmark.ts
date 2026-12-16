import assert from "node:assert/strict";
import { cpus } from "node:os";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const fingerprint = async (path: string) => {
	const data = await Bun.file(path).bytes();
	return { path, bytes: data.length, sha256: Bun.SHA256.hash(data, "hex") };
};
const inputs = await Promise.all(
	["artifacts/index.html", "artifacts/solid/index.html"].map(fingerprint),
);
assert.notEqual(inputs[0].sha256, inputs[1].sha256);
const browser = await chromium.launch();
try {
	const raw: {
		pair: number;
		path: string;
		navigation: number;
		interaction: number;
	}[] = [];
	for (let pair = -2; pair < 20; pair++) {
		for (const input of pair % 2 ? inputs.toReversed() : inputs) {
			const context = await browser.newContext({ offline: true });
			const page = await context.newPage();
			const errors: string[] = [];
			page.on("pageerror", (error) => errors.push(error.message));
			await page.goto(pathToFileURL(input.path).href);
			const timing = await page.evaluate(() => {
				const navigation = performance.getEntriesByType(
					"navigation",
				)[0] as PerformanceNavigationTiming;
				const trigger = document.querySelector<HTMLButtonElement>("#open");
				const dialog = document.querySelector("dialog");
				if (!trigger || !dialog || dialog.open)
					throw Error("Invalid initial state");
				trigger.focus();
				const start = performance.now();
				trigger.click();
				const width = dialog.getBoundingClientRect().width;
				const interaction = performance.now() - start;
				if (!dialog.open || !width || !dialog.contains(document.activeElement))
					throw Error("Dialog did not open with focus");
				return { navigation: navigation.loadEventEnd, interaction };
			});
			await context.close();
			assert.deepEqual(errors, []);
			assert(timing.navigation > 0 && timing.interaction >= 0);
			raw.push({ pair, path: input.path, ...timing });
		}
	}
	const medians = inputs.map(({ path }) => {
		const samples = raw.filter((row) => row.path === path && row.pair >= 0);
		assert.equal(samples.length, 20);
		const median = (key: "navigation" | "interaction") => {
			const sorted = samples.map((row) => row[key]).sort((a, b) => a - b);
			return (sorted[9] + sorted[10]) / 2;
		};
		return {
			path,
			navigation: median("navigation"),
			interaction: median("interaction"),
		};
	});
	for (const input of inputs)
		assert.deepEqual(await fingerprint(input.path), input);
	await Bun.write(
		"evidence/benchmark.json",
		JSON.stringify(
			{
				utc: new Date(),
				bun: Bun.version,
				chromium: browser.version(),
				platform: process.platform,
				arch: process.arch,
				cpu: cpus()[0].model,
				inputs,
				unit: "ms",
				warmup: "pair < 0",
				medians,
				raw,
			},
			null,
			2,
		),
	);
	console.log(medians);
} finally {
	await browser.close();
}
