import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type CheckEvent, checkProject } from "../src/app";
import { adapterContractVersion } from "../src/contract";
import { writer } from "../src/ndjson";
import { AdapterRegistry } from "../src/registry";
import { webAdapter } from "../src/web";

/**
 * Two isolated targets: the Web target completes, the Flutter target is held
 * by a controlled barrier. The consumer must parse a real finding from the
 * first before the second is released. Reading after the process would exit
 * cannot prove this.
 */
test("a real finding reaches the consumer before the blocked target", async () => {
	const root = mkdtempSync(join(tmpdir(), "xprax-barrier-"));
	mkdirSync(join(root, "a"));
	mkdirSync(join(root, "b"));
	writeFileSync(
		join(root, "a", "index.html"),
		'<p style="color:#777777;background:#ffffff">first</p>',
	);
	writeFileSync(join(root, "b", "pubspec.yaml"), "name: b\n");
	let release: () => void = () => {};
	const barrier = new Promise<void>((done) => {
		release = done;
	});
	const registry = new AdapterRegistry()
		.register({ contractVersion: adapterContractVersion, adapter: webAdapter })
		.register({
			contractVersion: adapterContractVersion,
			adapter: {
				id: "held",
				version: "1",
				contractVersion: adapterContractVersion,
				supports: (target) => target.kind === "flutter",
				extract: async () => {
					await barrier;
					return { facts: [], gaps: [], checked: 0 };
				},
			},
		});
	const events: CheckEvent[] = [];
	const lines: string[] = [];
	const stream = writer("barrier-run", (line) => lines.push(line));
	const checking = checkProject({
		root,
		registry,
		runId: "barrier-run",
		emit: (event) => {
			events.push(event);
			if (event.type !== "progress") stream.event(event);
		},
	});
	try {
		const deadline = Date.now() + 5000;
		while (
			!events.some((event) => event.type === "finding") &&
			Date.now() < deadline
		)
			await new Promise((done) => setTimeout(done, 5));
		const early = events.filter(
			(event): event is Extract<CheckEvent, { type: "finding" }> =>
				event.type === "finding",
		);
		expect(early).toHaveLength(1);
		expect(early[0].finding.ruleId).toBe("web.text-contrast");
		expect(early[0].finding.target).toBe("web:a");
		expect(early[0].finding.observed).toMatchObject({ surface: "#ffffff" });
		// The held target has not contributed anything yet.
		expect(events.some((event) => event.type === "progress")).toBe(false);
		release();
		const result = await checking;
		stream.finish(result);
		expect(lines.length).toBeGreaterThanOrEqual(3);
		const records = lines.map((line) => JSON.parse(line));
		expect(records.map((record) => record.seq)).toEqual(
			records.map((_: unknown, index: number) => index),
		);
		expect(records.filter((record) => record.type === "finished")).toHaveLength(
			1,
		);
	} finally {
		release();
		rmSync(root, { recursive: true, force: true });
	}
});
