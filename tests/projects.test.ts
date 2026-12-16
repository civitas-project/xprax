import { expect, test } from "bun:test";
import { engines, launch } from "./browsers";

for (const engine of engines)
	test(`${engine.name()} offline project keyboard and backup`, async () => {
		const browser = await launch(engine);
		try {
			const p = await browser.newPage({
				offline: true,
				viewport: { width: 320, height: 720 },
			});
			p.setDefaultTimeout(2500);
			await p.goto(
				new URL("../artifacts/solid/XPRAX_Studio.html", import.meta.url).href,
			);
			const open = () =>
				p.getByText("Proyek lokal", { exact: true }).press("Enter");
			const name = p.getByLabel("Nama proyek");
			const ink = p.getByLabel("Warna teks");
			const backup = p.getByLabel("Cadangan JSON");
			const press = (name: string) =>
				p.getByRole("button", { name, exact: true }).press("Enter");
			await open();
			await p.keyboard.press("Tab");
			expect(await name.evaluate((el) => el === document.activeElement)).toBe(
				true,
			);
			await name.fill("  ");
			await name.press("Enter");
			expect(await name.getAttribute("aria-invalid")).toBe("true");
			await name.fill("Atlas");
			await ink.fill("#123456");
			await p.getByLabel("Tema gelap").press("Space");
			await name.press("Enter");
			await press("Buat cadangan");
			const raw = await backup.inputValue();
			expect(JSON.parse(raw)).toEqual({
				version: 1,
				name: "Atlas",
				dark: true,
				text: "#123456",
			});
			await p.reload();
			await open();
			await press("Buka simpanan");
			expect(await name.inputValue()).toBe("Atlas");
			expect(await ink.inputValue()).toBe("#123456");
			expect(await p.getByLabel("Tema gelap").isChecked()).toBe(true);
			await name.fill("Draft");
			await backup.fill(raw.replace("#123456", "bad"));
			await press("Buka cadangan");
			expect(await backup.getAttribute("aria-invalid")).toBe("true");
			await name.fill("Draft 2");
			expect(await backup.getAttribute("aria-describedby")).toBe(
				"backup-error",
			);
			expect(await p.locator("#backup-error").textContent()).toContain(
				"tidak valid",
			);
			await name.fill("Draft");
			expect(await name.inputValue()).toBe("Draft");
			await backup.fill(raw.replace("{", '{"da\\u0072k":false,'));
			await press("Buka cadangan");
			expect(await name.inputValue()).toBe("Draft");
			await backup.fill(raw);
			await press("Buka cadangan");
			expect(await name.inputValue()).toBe("Atlas");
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
