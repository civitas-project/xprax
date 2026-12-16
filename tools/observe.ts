import { appendFileSync } from "node:fs";
import type { Browser } from "playwright";

const run = process.env.XPRAX_DIALOG_RUN;
export const output =
	run && /^\d+$/.test(run) ? `evidence/current/${run}` : undefined;
function log(row: object) {
	if (output)
		appendFileSync(`${output}/events.jsonl`, `${JSON.stringify(row)}\n`);
}
export async function available(host: string, launch: () => Promise<Browser>) {
	try {
		return await launch();
	} catch (error) {
		log({ host, reason: "browser launch failed" });
		throw error;
	}
}
export function observer(browser?: Browser, theme = "default") {
	const host = browser?.browserType().name() ?? "bun";
	const runtime = browser?.version() ?? Bun.version;
	return async (scenario: string, check: () => void | Promise<void>) => {
		const id = `${scenario}/${host}/${theme}`;
		try {
			await check();
		} catch (error) {
			log({ id, runtime, status: "fail", outcome: `${scenario} check failed` });
			throw error;
		}
		log({
			id,
			runtime,
			status: "pass",
			outcome: `${scenario} assertions completed`,
		});
	};
}
