import { expect, test } from "bun:test";
import {
	chmodSync,
	mkdirSync,
	mkdtempSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = "evidence/m67-m70/package/verify.sh";

function shim(dir: string, name: string, body: string) {
	const file = join(dir, name);
	writeFileSync(file, `#!/bin/sh\n${body}\n`);
	chmodSync(file, 0o755);
	return file;
}

function run(env: Record<string, string>) {
	const result = Bun.spawnSync(["bash", script], {
		env: { ...process.env, ...env },
	});
	return {
		exit: result.exitCode,
		out: result.stdout.toString() + result.stderr.toString(),
	};
}

test("package verification propagates each probe failure", () => {
	const dir = mkdtempSync(join(tmpdir(), "verify-"));
	try {
		const consumer = join(dir, "consumer");
		mkdirSync(join(consumer, "node_modules", "xprax"), { recursive: true });
		const ok = shim(dir, "ok", "echo OK");
		const bun = shim(dir, "bun-fail", 'echo "bun boom"; exit 3');
		const node = shim(dir, "node-fail", 'echo "node boom"; exit 4');
		const base = {
			XPRAX_VERIFY_CONSUMER: consumer,
			XPRAX_TSC: ok,
		};
		const bunFail = run({ ...base, XPRAX_BUN: bun, XPRAX_NODE: ok });
		expect(bunFail.exit).toBe(3);
		expect(bunFail.out).toContain("bun: bun boom");
		expect(bunFail.out).toContain("node: OK");
		expect(bunFail.out).toContain("tsc: OK");
		const nodeFail = run({ ...base, XPRAX_BUN: ok, XPRAX_NODE: node });
		expect(nodeFail.exit).toBe(4);
		expect(nodeFail.out).toContain("bun: OK");
		expect(nodeFail.out).toContain("node: node boom");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("real consumer path passes all probes", () => {
	const result = run({});
	expect(result.exit).toBe(0);
	expect(result.out).toContain("bun: OK");
	expect(result.out).toContain("node: OK");
	expect(result.out).toContain("tsc: OK");
}, 120_000);
