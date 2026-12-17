import { createSignal } from "solid-js";
import { Contrast } from "./contrast";
import { Project } from "./project";

type View = "project" | "contrast";
const views: View[] = ["project", "contrast"];

export function App() {
	const [view, setView] = createSignal<View>("project");
	function select(next: View) {
		setView(next);
		document.getElementById(`tab-${next}`)?.focus();
	}
	function onKeyDown(event: KeyboardEvent) {
		const index = views.indexOf(view());
		let next: View | undefined;
		if (event.key === "ArrowRight") next = views[(index + 1) % views.length];
		else if (event.key === "ArrowLeft")
			next = views[(index - 1 + views.length) % views.length];
		else if (event.key === "Home") next = views[0];
		else if (event.key === "End") next = views[views.length - 1];
		if (!next) return;
		event.preventDefault();
		select(next);
	}
	return (
		<>
			<header>
				<strong>
					<svg aria-hidden="true" width="30" height="30" viewBox="0 0 30 30">
						<path
							fill="currentColor"
							d="M0 2h9l21 26h-9zM0 28l9-12 5 6-5 6zM16 8l5-6h9l-9 12z"
						/>
					</svg>
					XPRAX Studio
				</strong>
				<div class="tabs" role="tablist" aria-label="Tampilan Studio">
					<button
						type="button"
						role="tab"
						id="tab-project"
						aria-controls="panel-project"
						aria-selected={view() === "project"}
						tabIndex={view() === "project" ? 0 : -1}
						onClick={() => select("project")}
						onKeyDown={onKeyDown}
					>
						Proyek
					</button>
					<button
						type="button"
						role="tab"
						id="tab-contrast"
						aria-controls="panel-contrast"
						aria-selected={view() === "contrast"}
						tabIndex={view() === "contrast" ? 0 : -1}
						onClick={() => select("contrast")}
						onKeyDown={onKeyDown}
					>
						Kontras
					</button>
				</div>
			</header>
			<main>
				<div
					role="tabpanel"
					id="panel-project"
					aria-labelledby="tab-project"
					hidden={view() !== "project"}
				>
					<Project />
				</div>
				<div
					role="tabpanel"
					id="panel-contrast"
					aria-labelledby="tab-contrast"
					hidden={view() !== "contrast"}
				>
					<Contrast />
				</div>
			</main>
		</>
	);
}
