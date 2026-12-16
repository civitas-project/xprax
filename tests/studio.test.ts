import { expect, test } from "bun:test";
import { contrast, suggestInk } from "../packages/analyzer";
import { engines, launch } from "./browsers";

test("normal text contrast uses raw ratio and rejects non-opaque colors", () => {
	expect(contrast("#ffffff", "#000000").ratio).toBe(21);
	expect(contrast("#777777", "#070707").pass).toBe(false);
	expect(() => contrast("#ffffff00", "#000000")).toThrow();
});
test("suggestion passes on both sides of middle gray", () => {
	for (const surface of ["#121212", "#757575", "#777777", "#ffffff"])
		expect(contrast(suggestInk(surface), surface).pass).toBe(true);
});
for (const engine of engines)
	test(`solid ${engine.name()} offline contrast editor`, async () => {
		const browser = await launch(engine);
		try {
			const p = await browser.newPage({
				offline: true,
				viewport: { width: 320, height: 720 },
			});
			p.setDefaultTimeout(3000);
			await p.goto(
				new URL("../artifacts/solid/XPRAX_Studio.html", import.meta.url).href,
			);
			const field = p.getByLabel("Warna teks");
			await field.fill("oops");
			await p.keyboard.press("Enter");
			expect(await field.getAttribute("aria-invalid")).toBe("true");
			expect(await p.locator("#ink-error").textContent()).toBe(
				"Masukkan # dan enam digit heksadesimal.",
			);
			expect(await p.locator("output").textContent()).toBe("");
			expect(await p.locator("a").getAttribute("href")).toBeNull();
			await field.fill("#777777");
			await p.keyboard.press("Enter");
			expect(await p.locator("output").innerText()).toContain("Gagal");
			expect(
				await p.locator("#sample").evaluate((el) => getComputedStyle(el).color),
			).toBe("rgb(119, 119, 119)");
			await p.getByText("Konteks agen").click();
			const data = JSON.parse(await p.locator("pre").innerText());
			expect(data.version).toBe(1);
			expect(data.result.pass).toBe(false);
			expect(data.authorization).toBe("read-only");
			const download = p.waitForEvent("download");
			await p.getByRole("link", { name: "Unduh JSON" }).click();
			expect(await Bun.file(await (await download).path()).json()).toEqual(
				data,
			);
			await p.getByRole("button", { name: "Gunakan #000000" }).click();
			expect(await field.inputValue()).toBe("#000000");
			expect(JSON.parse(await p.locator("pre").innerText()).result.pass).toBe(
				true,
			);
			expect(await field.evaluate((el) => el === document.activeElement)).toBe(
				true,
			);
			await field.fill("#ffffff");
			expect(await p.locator("pre").textContent()).toBe("");
			expect(await p.locator("a").getAttribute("href")).toBeNull();
			expect(await p.locator("output").textContent()).toBe("");
			await p.keyboard.press("Enter");
			await p.getByLabel("Tema gelap").check();
			expect(await p.locator("output").innerText()).toContain("Lulus");
			await p.getByLabel("Tema gelap").uncheck();
			expect(await p.locator("output").innerText()).toContain("Gagal");
			expect(await field.inputValue()).toBe("#ffffff");
			await p.getByRole("button", { name: "Pulihkan" }).click();
			expect(await p.locator("output").innerText()).toContain("Lulus");
			await p.getByLabel("Tema gelap").check();
			expect(await field.inputValue()).toBe("#ffffff");
			await field.fill("");
			await field.fill("#ffffff");
			await p.getByLabel("Tema gelap").uncheck();
			expect(await field.inputValue()).toBe("#ffffff");
			expect(await p.locator("output").innerText()).toContain("Gagal");
			await p.getByLabel("Tema gelap").check();
			expect(
				await p
					.locator("#sample")
					.evaluate((el) => getComputedStyle(el).backgroundColor),
			).toBe("rgb(20, 26, 33)");
			await p.addStyleTag({ content: "html{font-size:200%}" });
			expect(
				await p.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth,
				),
			).toBe(true);
		} finally {
			await browser.close();
		}
	}, 30000);
