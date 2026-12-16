import { expect, test } from "bun:test";
import type axe from "axe-core";
import oracle from "../fixtures/atlas-oracle.json";
import { engines, launch } from "./browsers";

const digest = Bun.SHA256.hash(
	await Bun.file("fixtures/atlas.json").bytes(),
	"hex",
);
const dir = "evidence/current/atlas";
for (const engine of engines)
	test(`Atlas ${engine.name()} C01-C08`, async () => {
		const host = engine.name(),
			file = `${dir}/${host}.json`,
			rows: unknown[][] = [],
			run = process.env.ATLAS_RUN;
		await Bun.write(file, JSON.stringify({ host, run, status: "pending" }));
		const browser = await launch(engine);
		try {
			expect(digest).toBe(
				(await Bun.file("fixtures/atlas.sha256").text()).trim(),
			);
			const build = await Bun.build({
				entrypoints: ["examples/atlas.ts"],
				target: "browser",
				format: "iife",
			});
			expect(build.success).toBe(true);
			const p = await browser.newPage({ offline: true });
			p.setDefaultTimeout(2000);
			await p.setContent(
				'<!doctype html><html lang="en"><title>Atlas</title><main><h1 tabindex="-1">Projects</h1><button id="open"></button><output></output><dialog aria-labelledby="title"><h2 id="title"></h2><p></p><output></output></dialog></main></html>',
			);
			await p.addScriptTag({ content: await build.outputs[0].text() });
			await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
			const trigger = p.locator("#open"),
				cancel = p.getByRole("button", { name: "Cancel" }),
				submit = p.getByRole("button", { name: "Delete Atlas", exact: true });
			async function trace(c: string, action: string, id: string) {
				rows.push([
					c,
					id,
					action,
					...(await p.evaluate(() => {
						const dialog = document.querySelector(
							"dialog",
						) as HTMLDialogElement;
						const { state, attempt, effects } = dialog.dataset;
						return [
							dialog.open,
							state,
							Number(attempt),
							Number(effects),
							document.querySelector(
								dialog.open ? "dialog output" : "main > output",
							)?.textContent || "none",
						];
					})),
				]);
			}
			const open = async () => {
				await trigger.focus();
				await trigger.press("Enter");
			};
			const finish = (index: number, ok: boolean) =>
				p.evaluate(
					([i, result]: [number, boolean]) =>
						Reflect.get(window, "finish")(i, result),
					[index, ok] as [number, boolean],
				);
			await open();
			expect(
				await p.getByRole("dialog", { name: "Delete Atlas?" }).count(),
			).toBe(1);
			expect(await p.locator("dialog p").textContent()).toBe("project.atlas");
			expect(await cancel.evaluate((e) => e === document.activeElement)).toBe(
				true,
			);
			await trace("C01", "open", "delete.open");
			for (const theme of ["light", "dark"]) {
				await p.evaluate((t) => {
					document.documentElement.style.colorScheme = t;
					for (const node of document.querySelectorAll<HTMLElement>(
						"body,dialog,button",
					)) {
						node.style.backgroundColor = t === "dark" ? "#171717" : "#fff";
						node.style.color = t === "dark" ? "#fff" : "#171717";
					}
				}, theme);
				expect(
					await p.evaluate(async () =>
						(
							await (window as unknown as { axe: typeof axe }).axe.run()
						).violations.map((v) => v.id),
					),
				).toEqual([]);
			}
			await p.keyboard.press("Shift+Tab");
			expect(await submit.evaluate((e) => e === document.activeElement)).toBe(
				true,
			);
			await p.keyboard.press("Tab");
			await p.keyboard.press("Escape");
			await p.locator("dialog").waitFor({ state: "hidden" });
			expect(await trigger.evaluate((e) => e === document.activeElement)).toBe(
				true,
			);
			await open();
			await cancel.click();
			await trace("C02", "dismiss", "cancel");
			await open();
			await submit.click();
			await trace("C03", "submit", "confirm");
			await submit.click();
			await trace("C03", "repeat", "confirm");
			await finish(0, false);
			await trace("C04", "fail", "operation.status");
			await submit.click();
			await trace("C04", "retry", "confirm");
			await finish(0, true);
			await trace("C05", "stale", "operation.status");
			await finish(1, true);
			await trace("C04", "success", "operation.status");
			await cancel.click();
			await open();
			await trace("C07", "reopen", "delete.open");
			await submit.click();
			await cancel.click();
			await trace("C06", "dismiss", "cancel");
			await finish(0, true);
			await trace("C06", "success", "operation.status");
			await open();
			await trigger.evaluate((e) => e.remove());
			await cancel.click();
			const fallback = await p
				.locator("h1")
				.evaluate((e) => e === document.activeElement);
			expect(fallback).toBe(true);
			await trace("C08", "fallback", "cancel");
			expect(rows).toEqual(oracle);
			await Bun.write(
				file,
				JSON.stringify(
					{
						host,
						digest,
						run,
						rows,
						details: { version: browser.version(), fallback },
					},
					null,
					2,
				),
			);
		} catch (error) {
			await Bun.write(
				file,
				JSON.stringify({ host, run, rows, error: String(error) }),
			);
			throw error;
		} finally {
			await browser.close();
		}
	}, 30000);
