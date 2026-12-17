import { createSignal, For, onCleanup, onMount, Show } from "solid-js";
import type { Finding, Gap, SourceRef } from "../../cli/src/contract";
import { fetchState, rescan, type StudioState, subscribe } from "./api";

function where(source?: SourceRef): string {
	if (!source) return "";
	return `${source.file}:${source.line ?? 1}:${source.column ?? 1}`;
}

function ratioLine(finding: Finding): string {
	const observed = (finding.observed ?? {}) as Record<string, unknown>;
	const expected = (finding.expected ?? {}) as Record<string, unknown>;
	const ratio =
		typeof observed.ratio === "number" ? observed.ratio.toFixed(2) : "?";
	const minimum =
		typeof expected.minimum === "number" ? expected.minimum : undefined;
	const pair = [observed.text, observed.surface]
		.filter((value) => typeof value === "string")
		.join(" pada ");
	return `${pair || "Warna"} = ${ratio}:1${minimum === undefined ? "" : ` < ${minimum}:1`}`;
}

function FindingItem(props: { finding: Finding }) {
	return (
		<li class="finding">
			<p class="where">
				{props.finding.ruleId} · {where(props.finding.source)}
			</p>
			<p class="ratio">{ratioLine(props.finding)}</p>
			<p>{props.finding.message}</p>
			<p class="muted">{props.finding.verification}</p>
		</li>
	);
}

function GapItem(props: { gap: Gap }) {
	const location = () => where(props.gap.source);
	return (
		<li class="gap">
			<p>{props.gap.summary}</p>
			<p class="where">
				{[props.gap.ruleId ?? props.gap.kind, location()]
					.filter(Boolean)
					.join(" · ")}
			</p>
		</li>
	);
}

function Details(props: { state: StudioState }) {
	return (
		<>
			<section class="panel">
				<h2>Ringkasan</h2>
				<dl class="facts">
					<dt>Root</dt>
					<dd>{props.state.root}</dd>
					<dt>Scope</dt>
					<dd>{props.state.scope}</dd>
					<dt>Exit</dt>
					<dd>{props.state.exit}</dd>
					<dt>Proyek</dt>
					<dd>{props.state.summary.projects}</dd>
					<dt>Diperiksa</dt>
					<dd>{props.state.summary.checked}</dd>
					<dt>Temuan</dt>
					<dd>{props.state.summary.findings}</dd>
					<dt>Gap</dt>
					<dd>{props.state.summary.gaps}</dd>
				</dl>
			</section>
			<section class="panel">
				<h2>Proyek</h2>
				<ul class="plain">
					<For each={props.state.projects}>
						{(project) => (
							<li>
								<strong>{project.id}</strong>{" "}
								<span class="badge">{project.kind}</span> exit {project.exit} ·{" "}
								{project.summary.checked} checked · {project.summary.findings}{" "}
								finding · {project.summary.gaps} gap
							</li>
						)}
					</For>
				</ul>
			</section>
			<section class="panel">
				<h2>Temuan</h2>
				<Show
					when={props.state.findings.length}
					fallback={<p class="muted">Tidak ada temuan.</p>}
				>
					<ul class="plain">
						<For each={props.state.findings}>
							{(finding) => <FindingItem finding={finding} />}
						</For>
					</ul>
				</Show>
			</section>
			<section class="panel">
				<h2>Gap bukti</h2>
				<Show
					when={props.state.gaps.length}
					fallback={<p class="muted">Tidak ada gap.</p>}
				>
					<ul class="plain">
						<For each={props.state.gaps}>{(gap) => <GapItem gap={gap} />}</For>
					</ul>
				</Show>
			</section>
			<section class="panel">
				<h2>Batasan</h2>
				<ul class="plain">
					<For each={props.state.limitations}>
						{(limit) => <li>{limit}</li>}
					</For>
				</ul>
			</section>
		</>
	);
}

export function Project() {
	const [state, setState] = createSignal<StudioState>();
	const [error, setError] = createSignal("");
	// The SSE initial frame already carries the state. A slower fetch must
	// never overwrite a newer event.
	let eventsArrived = false;
	const stop = subscribe((event) => {
		eventsArrived = true;
		if (event.type === "result") {
			setState(event.state);
			setError("");
		} else setState((current) => current && { ...current, scanning: true });
	});
	onCleanup(stop);
	onMount(() => {
		let alive = true;
		fetchState()
			.then((next) => {
				if (alive && !eventsArrived) setState(next);
			})
			.catch((cause) => {
				if (alive && !eventsArrived)
					setError(cause instanceof Error ? cause.message : String(cause));
			});
		onCleanup(() => {
			alive = false;
		});
	});
	const status = () => {
		const current = state();
		if (error()) return `Error: ${error()}`;
		if (!current) return "Memuat…";
		if (current.scanning) return "Memindai…";
		if (current.error) return `Error: ${current.error}`;
		return `Exit ${current.exit} · generasi ${current.generation}`;
	};
	const body = () => {
		const current = state();
		if (!current) return <p class="muted">{error() || "Memuat hasil…"}</p>;
		return <Details state={current} />;
	};
	return (
		<>
			<div class="view-head">
				<div>
					<h1>Proyek</h1>
					<p class="muted">
						Hasil evaluasi CLI untuk proyek yang dilayani Studio ini.
					</p>
				</div>
				<div class="actions">
					<button
						type="button"
						class="action"
						onClick={() => {
							setState((current) => current && { ...current, scanning: true });
							void rescan().catch((cause) =>
								setError(
									cause instanceof Error ? cause.message : String(cause),
								),
							);
						}}
					>
						Rescan
					</button>
					<span role="status" aria-live="polite" class="state">
						{status()}
					</span>
				</div>
			</div>
			{body()}
		</>
	);
}
