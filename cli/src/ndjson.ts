import type { EvaluationResult, Finding, Gap } from "./contract";

type Base = { schemaVersion: "1"; runId: string; seq: number };
export type StreamEvent = Base &
	(
		| { type: "started"; target: string; root: string }
		| { type: "finding"; finding: Finding }
		| { type: "gap"; gap: Gap }
		| { type: "progress"; phase: string; checked?: number }
		| {
				type: "finished";
				summary: EvaluationResult["summary"];
				exit: 0 | 1 | 2;
		  }
	);

export function encode(result: EvaluationResult): string {
	const base = { schemaVersion: "1" as const, runId: result.run.id };
	const events: StreamEvent[] = [
		{
			...base,
			seq: 0,
			type: "started",
			target: result.target,
			root: result.source.root,
		},
		...result.findings.map((finding, index) => ({
			...base,
			seq: index + 1,
			type: "finding" as const,
			finding,
		})),
		...result.gaps.map((gap, index) => ({
			...base,
			seq: result.findings.length + index + 1,
			type: "gap" as const,
			gap,
		})),
		{
			...base,
			seq: result.findings.length + result.gaps.length + 1,
			type: "progress",
			phase: "evaluated",
			checked: result.summary.checked,
		},
		{
			...base,
			seq: result.findings.length + result.gaps.length + 2,
			type: "finished",
			summary: result.summary,
			exit: result.exit,
		},
	];
	return `${events.map((event) => JSON.stringify(event)).join("\n")}\n`;
}

/**
 * Incremental encoder: a record is written and flushed as soon as it exists,
 * so a consumer can read a finding while later targets are still blocked.
 */
export function writer(runId: string, write: (line: string) => void) {
	let seq = 0;
	const base = () => ({ schemaVersion: "1" as const, runId });
	return {
		event(
			event: StreamEvent extends infer E
				? E extends StreamEvent
					? Omit<E, "schemaVersion" | "runId" | "seq">
					: never
				: never,
		) {
			write(JSON.stringify({ ...base(), seq: seq++, ...event }));
		},
		finish(result: EvaluationResult) {
			this.event({
				type: "finished",
				summary: result.summary,
				exit: result.exit,
			});
		},
	};
}

export type Validation =
	| { complete: true; events: StreamEvent[] }
	| { complete: false; reason: string; events: StreamEvent[] };

export function read(text: string): Validation {
	const events: StreamEvent[] = [];
	const lines = text.split("\n");
	for (let index = 0; index < lines.length; index++) {
		const line = lines[index];
		if (!line.trim()) continue;
		let event: StreamEvent;
		try {
			event = JSON.parse(line);
		} catch {
			return {
				complete: false,
				reason: `malformed record at line ${index + 1}`,
				events,
			};
		}
		if (
			event?.schemaVersion !== "1" ||
			typeof event.runId !== "string" ||
			!Number.isSafeInteger(event.seq) ||
			typeof event.type !== "string"
		)
			return {
				complete: false,
				reason: `malformed record at line ${index + 1}`,
				events,
			};
		if (events.length) {
			const last = events[events.length - 1];
			if (event.runId !== events[0].runId)
				return { complete: false, reason: "mixed runs", events };
			if (
				event.type === "finished" &&
				events.some((e) => e.type === "finished")
			)
				return { complete: false, reason: "duplicate completion", events };
			if (events.some((e) => e.type === "finished"))
				return {
					complete: false,
					reason: `record after finished at line ${index + 1}`,
					events,
				};
			if (event.seq !== last.seq + 1)
				return { complete: false, reason: "missing sequence", events };
		} else if (event.seq !== 0)
			return { complete: false, reason: "missing sequence", events };
		events.push(event);
	}
	if (!events.length)
		return { complete: false, reason: "empty stream", events };
	if (events[events.length - 1].type !== "finished")
		return { complete: false, reason: "truncated stream", events };
	return { complete: true, events };
}

export function reassemble(events: StreamEvent[]) {
	const finished = events.find(
		(event): event is Extract<StreamEvent, { type: "finished" }> =>
			event.type === "finished",
	);
	return {
		findings: events.flatMap((event) =>
			event.type === "finding" ? [event.finding] : [],
		),
		gaps: events.flatMap((event) => (event.type === "gap" ? [event.gap] : [])),
		summary: finished?.summary,
		exit: finished?.exit,
	};
}

/** The stable projection shared by JSON, NDJSON, Studio and MCP. */
export function projection(result: EvaluationResult) {
	return {
		findings: result.findings,
		gaps: result.gaps,
		summary: result.summary,
		exit: result.exit,
	};
}
