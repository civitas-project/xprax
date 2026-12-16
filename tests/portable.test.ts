import { expect, test } from "bun:test";
import { chromium } from "playwright";
import oracle from "../fixtures/oracle.json";
import type { evaluate } from "../interchange/evaluate";

type RecordResult = Omit<ReturnType<typeof evaluate>, "status"> & {
	status: string;
};
function compare(actual: RecordResult[], expected: RecordResult[]) {
	expect(actual).toHaveLength(7);
	expect(expected).toHaveLength(7);
	for (const [i, result] of actual.entries()) {
		const { ratio, ...fields } = result;
		const { ratio: target, ...reference } = expected[i];
		expect(fields).toEqual(reference);
		if (target === null) expect(ratio).toBeNull();
		else {
			expect(typeof ratio).toBe("number");
			expect(Math.abs(Number(ratio) - target)).toBeLessThanOrEqual(1e-12);
		}
	}
}

test("built Chromium and independent Python match portable oracle", async () => {
	const build = await Bun.build({
		entrypoints: ["interchange/evaluate.ts"],
		target: "browser",
	});
	expect(build.success).toBe(true);
	const browser = await chromium.launch();
	try {
		const page = await browser.newPage();
		const input = await Bun.file("fixtures/portable.json").text();
		const js = await page.evaluate(
			async ({ source, input }) => {
				const url = URL.createObjectURL(
					new Blob([source], { type: "text/javascript" }),
				);
				const module: { evaluate: typeof evaluate } = await import(url);
				return (JSON.parse(input) as unknown[]).map(module.evaluate);
			},
			{ source: await build.outputs[0].text(), input },
		);
		const command = ["python3", "tools/contrast.py"];
		const run = Bun.spawnSync(command, { stdin: Buffer.from(input) });
		expect(run.exitCode, run.stderr.toString()).toBe(0);
		const python: RecordResult[] = JSON.parse(run.stdout.toString());
		compare(js, oracle);
		compare(python, oracle);
		compare(js, python);
		const mutant = js.map((row) =>
			row.id === "gray77"
				? {
						...row,
						status: Number(row.ratio?.toFixed(1)) >= 4.5 ? "pass" : "fail",
					}
				: row,
		);
		expect(() => compare(mutant, oracle)).toThrow();
		if (process.env.PORTABLE_EVIDENCE === "1")
			await Bun.write(
				"evidence/current/portable.json",
				JSON.stringify(
					{
						command: "PORTABLE_EVIDENCE=1 bun test tests/portable.test.ts",
						checker: `${command.join(" ")} < fixtures/portable.json`,
						versions: {
							bun: Bun.version,
							chromium: browser.version(),
							python: Bun.spawnSync(["python3", "--version"])
								.stdout.toString()
								.trim(),
						},
						roundedMutantRejected: true,
						js,
						python,
					},
					null,
					2,
				),
			);
	} finally {
		await browser.close();
	}
});
