import { expect, test } from "bun:test";
import { chromium } from "playwright";
import { analyze } from "../packages/analyzer";
import theme from "../themes/light.json";

test("Chromium: named modal vs unnamed leaking dialog with wrong restoration", async () => {
	const browser = await chromium.launch();
	try {
		for (const broken of [false, true]) {
			const page = await browser.newPage();
			await page.setContent(`<button id="trigger">Open</button><dialog ${broken ? "" : 'aria-label="Delete"'}><button id="cancel">Cancel</button><button id="delete">Delete</button></dialog><button id="outside">Other</button>
<script>const d=document.querySelector('dialog');trigger.onclick=()=>d.${broken ? "show" : "showModal"}();document.onkeydown=e=>{if(e.key==='Escape'){d.close();${broken ? "outside.focus()" : ""}}}</script>`);
			if (!broken)
				await page.evaluate(() => {
					const dialog = document.querySelector("dialog");
					dialog?.addEventListener("keydown", (event) => {
						if (
							event.key === "Tab" &&
							document.activeElement?.id ===
								(event.shiftKey ? "cancel" : "delete")
						) {
							event.preventDefault();
							document
								.getElementById(event.shiftKey ? "delete" : "cancel")
								?.focus();
						}
					});
				});
			await page.click("#trigger");
			const namedDialogs = await page
				.getByRole("dialog", { name: /\S/ })
				.count();
			const focus = () => page.evaluate(() => document.activeElement?.id ?? "");
			const tabs = [];
			for (const key of ["Tab", "Tab", "Shift+Tab"]) {
				await page.keyboard.press(key);
				tabs.push(await focus());
			}
			await page.keyboard.press("Escape");
			const input = {
				location: "fixture.html",
				reference: "confirm",
				evidence: "Chromium keyboard trace",
				theme,
				namedDialogs,
				tabs,
				controls: ["cancel", "delete"],
				afterClose: await focus(),
				trigger: "trigger",
			};
			const findings = analyze(input);
			expect(findings.map((f) => f.ruleId)).toEqual(
				broken ? ["name", "contain", "return"] : [],
			);
			expect(JSON.stringify(analyze(input))).toBe(JSON.stringify(findings));
			if (!broken) {
				for (const reference of [undefined, "bogus", "constructor"])
					expect(analyze({ ...input, reference }).map((f) => f.check)).toEqual([
						"reference",
					]);
				const bad = structuredClone(theme);
				bad.component.surface.$value = "{semantic.absent}";
				expect(
					analyze({ ...input, theme: bad, evidence: " " }).map((f) => f.check),
				).toEqual(["alias", "evidence"]);
			}
		}
	} finally {
		await browser.close();
	}
});
