import { expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { startStudio } from "../cli/src/studio";
import { launch } from "./browsers";
import { studioAssets } from "./studio-assets";

const failing = `<p style="color:#777777;background:#ffffff">Delete account</p>`;

test("unified Studio Project and Contrast views work in Chromium", async () => {
	const root = mkdtempSync(join(tmpdir(), "xprax-ui-"));
	writeFileSync(join(root, "index.html"), failing);
	const assets = await studioAssets();
	const studio = await startStudio({ root, open: false, port: 0, assets });
	const browser = await launch(chromium);
	try {
		const page = await browser.newPage();
		page.setDefaultTimeout(10_000);
		await page.goto(studio.url);
		const finding = page.locator(".finding .where").first();
		await finding.waitFor();
		expect(await finding.innerText()).toContain("web.text-contrast");
		await page.getByRole("tab", { name: "Kontras" }).click();
		const field = page.getByLabel("Warna teks");
		await field.fill("#777777");
		await page.getByRole("button", { name: "Uji warna" }).click();
		expect(await page.locator("output").innerText()).toContain("Gagal");
		await page.getByRole("tab", { name: "Proyek" }).click();
		await page.getByRole("button", { name: "Rescan" }).click();
		await page.locator(".state").filter({ hasText: "generasi 1" }).waitFor();
	} finally {
		await browser.close();
		await studio.stop();
		expect(studio.stats().watchers).toBe(0);
		rmSync(root, { recursive: true, force: true });
	}
}, 120_000);
