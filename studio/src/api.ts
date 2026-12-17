import type { StudioEvent, StudioState } from "../../cli/src/studio-api";

export type { StudioEvent, StudioState };

/** Read the current CLI projection. The API, not the UI, decides pass/fail. */
export async function fetchState(): Promise<StudioState> {
	const response = await fetch("/api/result", {
		headers: { accept: "application/json" },
	});
	if (!response.ok) throw Error(`Studio API answered ${response.status}`);
	return (await response.json()) as StudioState;
}

/** Subscribe to live rescans over SSE. Returns the unsubscribe function. */
export function subscribe(listener: (event: StudioEvent) => void): () => void {
	const events = new EventSource("/api/events");
	events.onmessage = (message) => {
		try {
			listener(JSON.parse(message.data) as StudioEvent);
		} catch {
			/* Ignore a malformed frame; the next result is authoritative. */
		}
	};
	return () => events.close();
}

export async function rescan(): Promise<void> {
	const response = await fetch("/api/rescan", { method: "POST" });
	if (!response.ok) throw Error(`Rescan answered ${response.status}`);
}
