import { expect, test } from "bun:test";
import { engines, launch } from "./browsers";

for (const engine of engines)
	test(`${engine.name()} owner can veto Escape and native close; disposal ends requests`, async () => {
		const browser = await launch(engine);
		try {
			const page = await browser.newPage();
			await page.setContent("<dialog><button>Close</button></dialog>");
			const source = await Bun.file("dist/dialog.js").text();
			await page.evaluate(async (source) => {
				const { mount } = await import(
					URL.createObjectURL(new Blob([source], { type: "text/javascript" }))
				);
				const events: string[] = [];
				const api = mount(document.querySelector("dialog"), {
					open: false,
					onOpenChange: (_: boolean, r: string) => events.push(r),
				});
				Object.assign(window, { api, events });
				api.update(true);
			}, source);
			await page.keyboard.press("Escape");
			await page.evaluate(() => document.querySelector("dialog")?.close());
			await page.waitForFunction("window.events.length===2", null, {
				timeout: 1500,
			});
			expect(await page.evaluate("window.events")).toEqual([
				"escape",
				"native",
			]);
			expect(await page.locator(":modal").count()).toBe(1);
			await page.evaluate(
				"api.update(false);api.update(true);api.dispose();api.request(true)",
			);
			expect(await page.locator(":modal").count()).toBe(0);
			expect(await page.evaluate("events.length")).toBe(2);
			await page.evaluate(async (source) => {
				const { mount } = await import(
					URL.createObjectURL(new Blob([source], { type: "text/javascript" }))
				);
				const dialog = document.querySelector("dialog");
				mount(dialog, { defaultOpen: true }).dispose();
				mount(dialog, { defaultOpen: true });
				await new Promise<void>((resolve) =>
					dialog?.addEventListener("close", () => resolve(), { once: true }),
				);
			}, source);
			expect(await page.locator(":modal").count()).toBe(1);
		} finally {
			await browser.close();
		}
	}, 30000);
