type Counts = {
	activations?: number;
	handlers?: number;
	effects: number;
	attempt?: string;
};
export function recommend(before: Counts, after?: Counts) {
	const counts =
		before.effects === 2 &&
		typeof before.activations === "number" &&
		typeof before.handlers === "number";
	const cause = !counts
		? "unknown"
		: before.activations === 1 && before.handlers === 2
			? "binding"
			: before.activations === 2 && before.handlers === 2
				? "guard"
				: "unknown";
	const comparable =
		after !== undefined &&
		typeof before.attempt === "string" &&
		after.attempt === before.attempt &&
		after.activations === before.activations &&
		after.handlers === before.handlers;
	const verification =
		after === undefined
			? "not tested"
			: !comparable
				? "not verified: attempt or counts not comparable"
				: after.effects === 1
					? "C03 passes after repair"
					: "C03 still fails";
	return {
		observation: "Two effects from one pending confirmation attempt",
		rule: "CONF-03",
		concepts: ["A3", "S5"],
		cause,
		causes: ["absent pending guard", "duplicate event binding"],
		evidence:
			cause === "guard"
				? {
						for: ["two activations", "one handler each"],
						against: ["no duplicate binding observed"],
					}
				: cause === "binding"
					? {
							for: ["one activation", "two handlers"],
							against: ["pending guard not exercised"],
						}
					: {
							for: ["two effects"],
							against: ["counts do not separate the causes"],
						},
		recommendation:
			cause === "binding"
				? "Remove the duplicate listener binding"
				: cause === "guard"
					? "Reuse the operation pending guard"
					: "Keep both causes open",
		regressionRisk:
			"Removing a needed listener could block retry after failure",
		verification,
		before,
		after: after ?? null,
		nextCheck:
			cause === "unknown"
				? "Count activations and handler invocations in one attempt"
				: after !== undefined && !comparable
					? "Repeat the repaired activation in the same pending attempt"
					: null,
	};
}
