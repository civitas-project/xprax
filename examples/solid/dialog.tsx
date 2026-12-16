import { createSignal, onCleanup, onMount } from "solid-js";
import { render } from "solid-js/web";
import { mount } from "../../packages/dialog";
import { operation } from "../../packages/operation";
import { css } from "../../styled-system/css";
import { Button, ThemeSwitch } from "./controls";
import { applyTheme } from "./theme";

const surface = css({
	bg: "surface",
	color: "text",
	font: "1rem / 1.5 system-ui",
	overflowWrap: "anywhere",
});
document.body.classList.add(...surface.split(" "));
let dark = new URL(location.href).searchParams.get("theme") === "dark";
applyTheme(dark);

function DialogDemo() {
	let dialog!: HTMLDialogElement,
		title!: HTMLHeadingElement,
		cancel!: HTMLButtonElement;
	let modal: ReturnType<typeof mount>;
	let timer: number | undefined;
	const op = operation();
	const [state, setState] = createSignal(op.state);
	const disabled = () => state() === "pending" || state() === "succeeded";
	const messages = {
		ready: "",
		pending: "Pending. Closing will not stop the simulation.",
		failed: "Failed. Retry or cancel.",
		succeeded: "Succeeded. No files changed.",
	};
	onMount(() => {
		modal = mount(dialog, { fallback: title });
		onCleanup(() => {
			window.clearTimeout(timer);
			modal.dispose();
		});
	});
	function confirm() {
		const retry = op.state === "failed";
		const finish = op.start();
		if (!finish) return;
		cancel.focus();
		setState(op.state);
		timer = window.setTimeout(() => {
			finish(retry);
			setState(op.state);
		}, 750);
	}
	return (
		<>
			<main
				class={css({
					maxWidth: "36rem",
					margin: "12vh auto",
					padding: "space",
				})}
			>
				<ThemeSwitch
					dark={dark}
					label="Dark mode"
					onChange={(value) => {
						dark = value;
						applyTheme(value);
					}}
				/>
				<p>Project settings / Simulation</p>
				<h1 ref={title} id="title" tabIndex={-1}>
					Atlas
				</h1>
				<p>
					Test deletion without changing any files. The first attempt fails.
					Retry to see success.
				</p>
				<Button
					id="open"
					onClick={(event) => {
						event.currentTarget.focus();
						modal.request(true);
					}}
				>
					Delete project
				</Button>
				<p role="status" id="result">
					{messages[state()]}
				</p>
			</main>
			<dialog
				ref={dialog}
				role="alertdialog"
				aria-labelledby="question"
				aria-describedby="detail"
				class={`${surface} ${css({ boxSizing: "border-box", width: "min(26rem, 94vw)", padding: "space", border: "1px solid", borderRadius: "1rem", "&::backdrop": { background: "rgb(0 0 0 / 56%)" } })}`}
			>
				<h2 id="question" class={css({ margin: "0", lineHeight: "1.2" })}>
					Delete Atlas?
				</h2>
				<p id="detail">
					This would permanently remove every file in Atlas. This simulation
					leaves your files intact.
				</p>
				<p role="status" id="feedback">
					{messages[state()]}
				</p>
				<footer
					class={css({
						display: "flex",
						flexWrap: "wrap",
						gap: "space",
						justifyContent: "end",
						"@media (max-width: 24rem)": { flexDirection: "column" },
					})}
				>
					<Button ref={cancel} id="cancel" onClick={() => modal.request(false)}>
						{disabled() ? "Close" : "Cancel"}
					</Button>
					<Button
						id="confirm"
						tone="danger"
						disabled={disabled()}
						onClick={confirm}
					>
						{state() === "failed" ? "Retry deletion" : "Delete Atlas"}
					</Button>
				</footer>
			</dialog>
		</>
	);
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root");
const start = () => render(() => <DialogDemo />, root);
let dispose = start();
window.addEventListener("pagehide", () => dispose());
window.addEventListener("pageshow", (event) => {
	if (event.persisted) dispose = start();
});
