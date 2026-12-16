import { expect, test } from "bun:test";
import {
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { start } from "../tools/evidence";
import { lockDirectory } from "../tools/lock";

test("old release cannot close a new writer's lock", () => {
	const dir = mkdtempSync(`${tmpdir()}/lock-`);
	try {
		const release = lockDirectory(dir);
		release();
		const next = lockDirectory(dir);
		try {
			release();
			expect(() => lockDirectory(dir)).toThrow();
		} finally {
			next();
		}
	} finally {
		rmSync(dir, { recursive: true });
	}
});

test("retargeting source after preview invalidates approval", async () => {
	const { prepare } = await import("../tools/token-write");
	const dir = mkdtempSync(`${tmpdir()}/token-`);
	try {
		writeFileSync(`${dir}/old`, "color ink 0 0 0");
		writeFileSync(`${dir}/new`, "color ink 1 1 1");
		writeFileSync(`${dir}/dst`, "{}");
		symlinkSync("old", `${dir}/src`);
		const plan = await prepare("kdl", `${dir}/src`, `${dir}/dst`, "{}");
		rmSync(`${dir}/src`);
		symlinkSync("new", `${dir}/src`);
		await expect(plan.commit()).rejects.toThrow("stale");
		expect(readFileSync(`${dir}/dst`, "utf8")).toBe("{}");
	} finally {
		rmSync(dir, { recursive: true });
	}
});

test("abrupt exit frees writer without erasing pending run", () => {
	const dir = mkdtempSync(`${tmpdir()}/lock-`);
	try {
		const child = Bun.spawnSync([
			"bun",
			"-e",
			`import {start} from './tools/evidence';start(${JSON.stringify(dir)});process.exit(9)`,
		]);
		expect(child.exitCode).toBe(9);
		const next = start(dir);
		next.release();
		expect(next.run).toBe(2);
	} finally {
		rmSync(dir, { recursive: true });
	}
});
test("token commit replaces inode and preserves subsequent edits", async () => {
	const { prepare } = await import("../tools/token-write");
	const dir = mkdtempSync(`${tmpdir()}/token-`);
	const src = `${dir}/tokens.kdl`,
		dst = `${dir}/tokens.json`;
	try {
		writeFileSync(src, "color ink 0 0 0");
		writeFileSync(dst, "{}");
		const inode = statSync(dst).ino;
		const plan = await prepare("kdl", src, dst, "{}");
		expect(readFileSync(dst, "utf8")).toBe("{}");
		await plan.commit();
		expect(statSync(dst).ino).not.toBe(inode);
		expect(readFileSync(dst, "utf8")).toBe(plan.output);
		writeFileSync(dst, "{ }");
		await expect(plan.commit()).rejects.toThrow("stale");
		expect(readFileSync(dst, "utf8")).toBe("{ }");
	} finally {
		rmSync(dir, { recursive: true });
	}
});
