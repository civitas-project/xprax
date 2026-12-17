import { expect, test } from "bun:test";
import {
	mkdirSync,
	mkdtempSync,
	renameSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkProject } from "../src/app";
import { mapPool } from "../src/pool";
import { createSession } from "../src/session";

function project(entries: Record<string, string>) {
	const root = mkdtempSync(join(tmpdir(), "xprax-m87-"));
	for (const [path, content] of Object.entries(entries)) {
		const file = join(root, path);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, content);
	}
	return root;
}
function normalize(result: Awaited<ReturnType<typeof checkProject>>) {
	return {
		exit: result.exit,
		findings: result.findings.map((finding) => ({
			id: finding.id,
			rule: finding.ruleId,
			observed: finding.observed,
		})),
		gaps: result.gaps.map((gap) => gap.summary).sort(),
	};
}

test("incremental results match full runs after edits, rename, delete and config change", async () => {
	const root = project({
		"site/index.html": `<style>:root{--ink:#767676} p{color:var(--ink);background:#fff}</style><p>shared</p>`,
		"site/other.html": `<p style="color:#777777;background:#fff">other</p>`,
	});
	const session = createSession();
	try {
		const first = await checkProject({ root, session });
		expect(first.exit).toBe(1);
		const second = await checkProject({ root, session });
		expect(normalize(second)).toEqual(normalize(first));
		expect(session.stats().hits).toBeGreaterThan(0);

		writeFileSync(
			join(root, "site/index.html"),
			`<style>:root{--ink:#777777} p{color:var(--ink);background:#fff}</style><p>shared</p>`,
		);
		const edited = await checkProject({ root, session });
		expect(normalize(edited)).toEqual(normalize(await checkProject({ root })));
		expect(normalize(edited)).not.toEqual(normalize(first));

		renameSync(join(root, "site/other.html"), join(root, "site/moved.html"));
		const renamed = await checkProject({ root, session });
		expect(normalize(renamed)).toEqual(normalize(await checkProject({ root })));

		rmSync(join(root, "site/moved.html"));
		const deleted = await checkProject({ root, session });
		expect(normalize(deleted)).toEqual(normalize(await checkProject({ root })));
		expect(
			deleted.findings.every(
				(finding) => finding.source.file !== "site/moved.html",
			),
		).toBe(true);

		writeFileSync(
			join(root, "xprax.json"),
			JSON.stringify({ schemaVersion: 1, targets: ["web"], exclude: ["site"] }),
		);
		const configured = await checkProject({ root, session });
		expect(normalize(configured)).toEqual(
			normalize(await checkProject({ root })),
		);
		expect(configured.findings).toEqual([]);
		expect(configured.exit).toBe(2);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("a file changed during extraction is not stored under its newer hash", () => {
	const root = project({ "index.html": "<p>first</p>" });
	const file = join(root, "index.html");
	const target = {
		id: "web:.",
		kind: "web" as const,
		root,
		files: [file],
	};
	const session = createSession();
	try {
		expect(session.lookup(target, "scope")).toBeUndefined();
		writeFileSync(file, "<p>changed during extraction</p>");
		session.store(target, "scope", {
			facts: [],
			gaps: [],
			checked: 0,
			inputs: [file],
		});
		expect(session.lookup(target, "scope")).toBeUndefined();
		expect(session.stats().entries).toBe(0);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("bounded concurrency preserves order and low-resource mode agrees", async () => {
	let active = 0;
	let peak = 0;
	const results = await mapPool([1, 2, 3, 4, 5, 6, 7, 8], 3, async (item) => {
		active++;
		peak = Math.max(peak, active);
		await new Promise((resolve) => setTimeout(resolve, 2));
		active--;
		return item * 2;
	});
	expect(peak).toBeLessThanOrEqual(3);
	expect(results).toEqual([2, 4, 6, 8, 10, 12, 14, 16]);
	const root = project({
		"a/index.html": `<p style="color:#777777;background:#fff">a</p>`,
		"b/index.html": `<p style="color:#767676;background:#fff">b</p>`,
	});
	try {
		const low = await checkProject({ root, lowResource: true });
		const normal = await checkProject({ root });
		expect(normalize(low)).toEqual(normalize(normal));
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
