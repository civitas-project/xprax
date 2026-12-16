import { expect, test } from "bun:test";
import { chromium } from "playwright";

test("native modal support", async () => {
	const browser = await chromium.launch();
	try {
		const page = await browser.newPage();
		await page.setContent("<dialog>Test</dialog>");
		await page
			.locator("dialog")
			.evaluate((el: HTMLDialogElement) => el.showModal());
		expect(await page.locator(":modal").count()).toBe(1);
	} finally {
		await browser.close();
	}
});
