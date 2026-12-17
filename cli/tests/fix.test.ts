import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import {
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkProject } from "../src/app";
import { applyPlan, fixProject, planDiff, planFixes } from "../src/fix";
import { explain } from "../src/inspect";

const failing = `<p style="color:#777777;background:#ffffff">Delete account</p>`;

function project(content: string) {
	const root = mkdtempSync(join(tmpdir(), "xprax-fix-"));
	writeFileSync(join(root, "index.html"), content);
	return { root, index: join(root, "index.html") };
}

test("preview leaves the tree identical and explains the finding", async () => {
	const { root, index } = project(failing);
	try {
		const before = readFileSync(index, "utf8");
		const outcome = await fixProject({ root, apply: false, runId: "fix" });
		expect(outcome.mode).toBe("preview");
		expect(outcome.plans).toHaveLength(1);
		expect(outcome.plans[0].before).toBe("#777777");
		expect(outcome.plans[0].after).toBe("#767676");
		expect(planDiff(outcome.plans[0])).toContain('-<p style="color:#777777');
		expect(readFileSync(index, "utf8")).toBe(before);
		const explanation = explain(outcome.result, outcome.plans[0].finding);
		expect(explanation).toMatchObject({
			reference: outcome.plans[0].finding,
			certainty: "verified",
			rule: { id: "web.text-contrast" },
		});
		if (explanation && "location" in explanation)
			expect(explanation.location.file).toBe("index.html");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("apply in a disposable copy fixes it and the second run has nothing to change", async () => {
	const { root, index } = project(failing);
	try {
		const mode = statSync(index).mode;
		const outcome = await fixProject({ root, apply: true });
		expect(outcome.applied).toEqual([
			{ finding: outcome.plans[0].finding, applied: true },
		]);
		expect(readFileSync(index, "utf8")).toContain("#767676");
		expect(statSync(index).mode).toBe(mode);
		expect(outcome.result.exit).toBe(0);
		const second = await fixProject({ root, apply: true });
		expect(second.plans).toEqual([]);
		expect(second.applied).toEqual([]);
		expect(second.exit).toBe(0);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("stale digests and changed ranges are refused without writing", async () => {
	const { root, index } = project(failing);
	try {
		const result = await checkProject({ root });
		const { plans } = planFixes(result, root);
		writeFileSync(index, failing.replace("Delete", "Remove"));
		const stale = applyPlan(plans[0]);
		expect(stale.applied).toBe(false);
		expect(stale.reason).toBe("source changed since the plan");
		const current = readFileSync(index, "utf8");
		const digest = createHash("sha256").update(current).digest("hex");
		const moved = applyPlan({
			...plans[0],
			digest,
			start: plans[0].start + 1,
			end: plans[0].end + 1,
		});
		expect(moved.applied).toBe(false);
		expect(moved.reason).toBe("range no longer holds the expected text");
		expect(readFileSync(index, "utf8")).toBe(current);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("shared literals and symlinked sources are refused", async () => {
	const { root } = project(
		`<style>p{color:#777777}</style><p style="color:#777777;background:#fff">a</p><p style="color:#777777;background:#fff">b</p>`,
	);
	const outside = mkdtempSync(join(tmpdir(), "xprax-outside-"));
	try {
		writeFileSync(join(outside, "target.html"), failing);
		symlinkSync(join(outside, "target.html"), join(root, "linked.html"));
		const result = await checkProject({ root });
		const { plans, refused } = planFixes(result, root);
		expect(plans).toEqual([]);
		expect(
			refused.filter((entry) => entry.reason.includes("shared or ambiguous")),
		).toHaveLength(2);
		expect(refused.some((entry) => entry.reason === "symlinked source")).toBe(
			true,
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(outside, { recursive: true, force: true });
	}
});

test("a CSS-only color is not offered for repair", async () => {
	const { root } = project(
		`<style>p{color:#777777;background:#ffffff}</style><p>styled</p>`,
	);
	try {
		const result = await checkProject({ root });
		const { plans, refused } = planFixes(result, root);
		expect(plans).toEqual([]);
		expect(refused[0].reason).toBe(
			"not a directly authored foreground literal",
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
