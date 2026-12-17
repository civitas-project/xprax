import { expect, test } from "bun:test";
import { operation } from "../packages/operation";

test("CONF-03 distinguishes activation and handler counts and tests repairs", async () => {
	const { recommend } = await import("../interchange/repair");
	const reports = [];
	for (const cause of ["guard", "binding", "unknown"]) {
		function exercise(repaired: boolean) {
			const task = operation();
			let handlers = 0,
				effects = 0;
			const button = new EventTarget();
			const bind = () => {
				const local = cause === "binding" ? operation() : task;
				const handler = () => {
					handlers++;
					if (local.start() || (!repaired && cause !== "binding")) effects++;
				};
				button.addEventListener("click", handler);
				return () => button.removeEventListener("click", handler);
			};
			const dispose = bind();
			if (cause === "binding") {
				if (repaired) dispose();
				bind();
			}
			const activations = cause === "binding" ? 1 : 2;
			for (let i = 0; i < activations; i++)
				button.dispatchEvent(new Event("click"));
			return { activations, handlers, effects };
		}
		const before = exercise(false),
			after = exercise(true);
		expect(before.effects).toBe(2);
		expect(after.effects).toBe(1);
		const report = recommend(
			cause === "unknown" ? { effects: 2 } : before,
			cause === "unknown" ? undefined : after,
		);
		expect(report.cause).toBe(cause);
		reports.push(report);
	}
	if (process.env.ATLAS_RUN)
		await Bun.write(
			"evidence/current/atlas/repairs.json",
			JSON.stringify(reports, null, 2),
		);
});

test("CONF-03 needs the original effect count and a comparable attempt", async () => {
	const { recommend } = await import("../interchange/repair");
	const before = {
		attempt: "pending-1",
		activations: 2,
		handlers: 2,
		effects: 2,
	};
	const after = {
		attempt: "pending-1",
		activations: 2,
		handlers: 2,
		effects: 1,
	};
	expect(recommend(before, after).verification).toBe("C03 passes after repair");
	expect(
		recommend(before, { ...after, attempt: "pending-2" }).verification,
	).not.toBe("C03 passes after repair");
	expect(recommend(before, { ...after, activations: 1 }).verification).not.toBe(
		"C03 passes after repair",
	);
	expect(recommend({ ...before, effects: 1 }, after).cause).toBe("unknown");
	expect(recommend({ effects: 2 }).cause).toBe("unknown");
	expect(recommend({ activations: 2, handlers: 4, effects: 2 }).cause).toBe(
		"unknown",
	);
});
