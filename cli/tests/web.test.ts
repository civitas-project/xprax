import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkProject } from "../src/app";

export function project(entries: Record<string, string>) {
	const root = mkdtempSync(join(tmpdir(), "xprax-m81-"));
	for (const [path, content] of Object.entries(entries)) {
		const file = join(root, path);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, content);
	}
	return {
		root,
		check: (target?: string) =>
			checkProject({ root, target, runId: "test-run" }),
		cleanup: () => rmSync(root, { recursive: true, force: true }),
	};
}

const example = `<!doctype html>
<html lang="en"><body>
  <p style="font:400 16px sans-serif;color:#777777;background-color:#FFFFFF">Delete account</p>
</body></html>`;

test("the first Web check fails at 4.48 and passes after the ink edit", async () => {
	const failing = project({ "index.html": example });
	try {
		const result = await failing.check();
		expect(result.exit).toBe(1);
		expect(result.findings).toHaveLength(1);
		const finding = result.findings[0];
		expect(finding.ruleId).toBe("web.text-contrast");
		expect(finding.observed).toMatchObject({
			text: "#777777",
			surface: "#ffffff",
		});
		expect((finding.observed as { ratio: number }).ratio).toBeCloseTo(4.478, 3);
		expect(finding.source.file).toBe("index.html");
		expect(finding.source.line).toBe(3);
		expect(finding.source.element).toContain("p[1]");
		expect(finding.verification).toContain("#");
		expect(finding.id).toBe(
			`web.text-contrast:index.html:${finding.source.line}:${finding.source.column}`,
		);
	} finally {
		failing.cleanup();
	}
	const passing = project({
		"index.html": example.replace("#777777", "#767676"),
	});
	try {
		const result = await passing.check();
		expect(result.exit).toBe(0);
		expect(result.findings).toEqual([]);
		expect(result.summary.checked).toBe(1);
	} finally {
		passing.cleanup();
	}
});

test("never rounds before comparing at the boundary", async () => {
	const boundary = project({
		"index.html": `<p style="color:#777777;background:#fff">a</p><p style="color:#767676;background:#fff">b</p>`,
	});
	try {
		const result = await boundary.check();
		expect(result.findings).toHaveLength(1);
		const ratio = (result.findings[0].observed as { ratio: number }).ratio;
		expect(ratio.toFixed(1)).toBe("4.5");
		expect(ratio).toBeLessThan(4.5);
	} finally {
		boundary.cleanup();
	}
});

test("resolves a shared custom property through CSS", async () => {
	const shared = project({
		"index.html": `<style>:root{--ink:#777777} p{color:var(--ink);background-color:#ffffff}</style><p>shared</p>`,
	});
	try {
		const result = await shared.check();
		expect(result.exit).toBe(1);
		expect(result.findings[0].observed).toMatchObject({ text: "#777777" });
	} finally {
		shared.cleanup();
	}
});

test("reports uncertainty instead of guessing a runtime background", async () => {
	const dynamic = project({
		"index.html": `<p style="color:#777777;background:var(--unknown)">runtime</p><div style="background:linear-gradient(#fff,#000)"><p style="color:#777777">gradient</p></div>`,
	});
	try {
		const result = await dynamic.check();
		expect(result.exit).toBe(2);
		expect(result.findings).toEqual([]);
		expect(result.gaps.length).toBeGreaterThanOrEqual(2);
	} finally {
		dynamic.cleanup();
	}
});

test("a non-applicable element is not a finding but gives no coverage", async () => {
	const hidden = project({
		"index.html": `<p hidden style="color:#777777;background:#fff">hidden</p>`,
	});
	try {
		const result = await hidden.check();
		expect(result.findings).toEqual([]);
		expect(result.summary.checked).toBe(0);
		expect(result.exit).toBe(2);
	} finally {
		hidden.cleanup();
	}
});
