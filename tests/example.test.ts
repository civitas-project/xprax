import { expect, test } from "bun:test";
import type axe from "axe-core";
import { chromium, type Page } from "playwright";
import { available, observer, output } from "../tools/observe";
import { engines, launch } from "./browsers";

async function checkAxe(page: Page) {
	expect(
		await page.evaluate(async () =>
			(
				await (window as unknown as { axe: typeof axe }).axe.run()
			).violations.map((v) => v.id),
		),
	).toEqual([]);
}

const solid = "artifacts/solid/index.html";
test(`solid isolated HTML keeps styling and interaction`, async () => {
	const browser = await available("chromium", () => chromium.launch());
	try {
		await observer(browser)("isolated", async () => {
			const page = await browser.newPage({ offline: true });
			await page.setContent(await Bun.file(solid).text());
			await page.locator("#open").waitFor();
			expect(
				await page.evaluate(() => getComputedStyle(document.body).fontFamily),
			).toContain("system-ui");
			await page.click("#open");
			expect(await page.locator(":modal").count()).toBe(1);
		});
	} finally {
		await browser.close();
	}
});

for (const engine of engines)
	for (const theme of ["light", "dark"])
		test(`solid ${engine.name()} ${theme}`, async () => {
			const browser = await available(engine.name(), () => launch(engine));
			const observe = observer(browser, theme);
			try {
				const page = await browser.newPage({
					offline: true,
					viewport: { width: 320, height: 600 },
					reducedMotion: "reduce",
				});
				page.setDefaultTimeout(3000);
				await page.goto(
					new URL(`../${solid}?theme=${theme}`, import.meta.url).href,
				);
				const open = page.locator("#open"),
					cancel = page.locator("#cancel"),
					confirm = page.locator("#confirm");
				await open.waitFor();
				await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
				await observe("initial-axe", () => checkAxe(page));
				await open.focus();
				await page.keyboard.press("Enter");
				const modal = page.getByRole("alertdialog", {
					name: "Delete Atlas?",
				});
				await observe("name", async () => {
					await modal.waitFor();
					expect(await page.locator(":modal").count()).toBe(1);
				});
				await observe("theme", async () => {
					expect(await page.locator(":focus").getAttribute("id")).toBe(
						"cancel",
					);
					expect(
						await cancel.evaluate((el) => getComputedStyle(el).outlineStyle),
					).toBe("solid");
					await checkAxe(page);
				});
				await observe("contain", async () => {
					await open.evaluate((el) => (el as HTMLElement).focus());
					expect(await page.locator(":focus").getAttribute("id")).toBe(
						"cancel",
					);
					await page.keyboard.press("Tab");
					expect(await page.locator(":focus").getAttribute("id")).toBe(
						"confirm",
					);
					await page.keyboard.press("Shift+Tab");
					expect(await page.locator(":focus").getAttribute("id")).toBe(
						"cancel",
					);
					await page.keyboard.press("Shift+Tab");
					expect(await page.evaluate(() => document.activeElement?.id)).toBe(
						"confirm",
					);
					await page.keyboard.press("Tab");
					expect(await page.evaluate(() => document.activeElement?.id)).toBe(
						"cancel",
					);
					expect(await modal.isVisible()).toBe(true);
					if (output)
						await page.screenshot({
							path: `${output}/${engine.name()}-${theme}.png`,
						});
					await page.addStyleTag({ content: "html{font-size:200%}" });
					await page.mouse.click(1, 1);
					expect(await modal.isVisible()).toBe(true);
					expect(
						await modal.evaluate((el) => el.scrollWidth <= el.clientWidth),
					).toBe(true);
					await page.keyboard.press("Escape");
					expect(await modal.isVisible()).toBe(false);
				});
				await observe("return", async () => {
					expect(await page.locator(":focus").getAttribute("id")).toBe("open");
				});
				await observe("confirm", async () => {
					await open.click();
					await cancel.click();
					expect(await page.locator("#result").textContent()).toBe("");
					await open.click();
					await confirm.click();
					expect(await confirm.isDisabled()).toBe(true);
					await cancel.click();
					await page.locator("#result").filter({ hasText: "Failed" }).waitFor();
					await open.click();
					await open.evaluate((el) => el.remove());
					await confirm.click();
					await page
						.locator("#feedback")
						.filter({ hasText: "Succeeded" })
						.waitFor();
				});
				await observe("fallback", async () => {
					await cancel.click();
					expect(await page.locator(":focus").getAttribute("id")).toBe("title");
				});
			} finally {
				await browser.close();
			}
		}, 30000);

test("Solid disposes a pending dialog and remounts after page restoration", async () => {
	const browser = await available("chromium", () => chromium.launch());
	try {
		await observer(browser)("restore", async () => {
			const page = await browser.newPage({ offline: true });
			await page.goto(new URL(`../${solid}`, import.meta.url).href);
			await page.clock.install();
			await page.click("#open");
			await page.click("#confirm");
			expect(
				await page.evaluate(() => {
					const old = document.querySelector("dialog");
					window.dispatchEvent(
						new PageTransitionEvent("pagehide", { persisted: true }),
					);
					window.dispatchEvent(
						new PageTransitionEvent("pageshow", { persisted: true }),
					);
					return (
						old &&
						!old.isConnected &&
						!old.open &&
						old.dispatchEvent(new Event("cancel", { cancelable: true }))
					);
				}),
			).toBe(true);
			await page.click("#open");
			await page.clock.fastForward(1000);
			expect(await page.textContent("#feedback")).toBe("");
			expect(await page.locator("#confirm").isEnabled()).toBe(true);
			await page.keyboard.press("Escape");
			expect(await page.locator(":focus").getAttribute("id")).toBe("open");
		});
	} finally {
		await browser.close();
	}
});
