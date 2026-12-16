import { expect, test } from "bun:test";
import type axe from "axe-core";
import { available, observer, output } from "../tools/observe";
import { engines, launch } from "./browsers";

for (const engine of engines)
	test(`${engine.name()} standalone themes and accessibility`, async () => {
		const browser = await available(engine.name(), () => launch(engine));
		try {
			const rows: object[] = [];
			for (const file of ["solid/index.html", "solid/XPRAX_Studio.html"]) {
				const path = `artifacts/${file}`;
				expect(await Bun.file(path).exists()).toBe(true);
				const p = await browser.newPage({
					offline: true,
					viewport: { width: 320, height: 720 },
				});
				const errors: string[] = [];
				p.on("pageerror", (e) => errors.push(e.message));
				p.on("request", (r) => {
					if (!r.isNavigationRequest() || !r.url().startsWith("file:"))
						errors.push(r.url());
				});
				await p.goto(new URL(`../${path}`, import.meta.url).href);
				await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
				for (const dark of [false, true]) {
					await observer(browser, dark ? "dark" : "light")(
						file === "solid/index.html" ? "index" : "studio",
						async () => {
							await p.locator("#dark").setChecked(dark);
							const colors = await p.evaluate(() => [
								getComputedStyle(document.body).backgroundColor,
								getComputedStyle(document.body).color,
							]);
							expect(colors).toEqual(
								dark
									? ["rgb(20, 26, 33)", "rgb(255, 255, 255)"]
									: ["rgb(255, 255, 255)", "rgb(20, 26, 33)"],
							);
							if (file === "solid/index.html") {
								await p.keyboard.press("Tab");
								await p.locator("#open").focus();
								const tokens = await p.evaluate(() => {
									const style = (selector: string) =>
										getComputedStyle(
											document.querySelector(selector) as HTMLElement,
										);
									return [
										style("#open").outlineColor,
										style("#confirm").backgroundColor,
										style("#confirm").color,
										style("main").paddingTop,
									];
								});
								expect(tokens).toEqual(
									dark
										? [
												"rgb(122, 209, 255)",
												"rgb(255, 140, 140)",
												"rgb(20, 10, 10)",
												"16px",
											]
										: [
												"rgb(0, 66, 184)",
												"rgb(173, 8, 23)",
												"rgb(255, 255, 255)",
												"16px",
											],
								);
							}
							const violations = await p.evaluate(async () =>
								(
									await (window as unknown as { axe: typeof axe }).axe.run()
								).violations.map((v) => v.id),
							);
							expect(violations).toEqual([]);
							if (output)
								await p.screenshot({
									path: `${output}/${engine.name()}-${file.replace("/", "-")}-${dark ? "dark" : "light"}.png`,
									fullPage: true,
								});
							const zoom = await p.addStyleTag({
								content: "html{font-size:200%}",
							});
							expect(
								await p.evaluate(
									() => document.documentElement.scrollWidth <= innerWidth,
								),
							).toBe(true);
							await zoom.evaluate((el) => el.parentNode?.removeChild(el));
							rows.push({
								file,
								dark,
								colors,
								violations,
								sha256: Bun.SHA256.hash(await Bun.file(path).bytes(), "hex"),
							});
							expect(errors).toEqual([]);
						},
					);
				}
				expect(errors).toEqual([]);
				await p.close();
			}
			if (output)
				await Bun.write(
					`${output}/${engine.name()}.json`,
					JSON.stringify(rows, null, 2),
				);
		} finally {
			await browser.close();
		}
	}, 60000);
