export function operation() {
	let state: "ready" | "pending" | "failed" | "succeeded" = "ready";
	let current = 0;
	return {
		get state() {
			return state;
		},
		start() {
			if (state === "pending" || state === "succeeded") return;
			state = "pending";
			const id = ++current;
			return (success: boolean) => {
				if (id === current && state === "pending")
					state = success ? "succeeded" : "failed";
			};
		},
	};
}
