import { createMemo, createSignal, onMount } from "solid-js";
import { evaluatePair, suggestInk } from "../../packages/analyzer";
import { css } from "../../styled-system/css";
import { Button, TextField, ThemeSwitch } from "./controls";
import { Projects } from "./projects";
import { applyTheme } from "./theme";

const token = (name: string) =>
	getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function analyze(text: string) {
	const surface = token("--surface");
	const evaluation = evaluatePair({ text, surface });
	const alternative = suggestInk(surface);
	return {
		version: 1,
		authorization: "read-only",
		task: "Review normal text contrast and suggest an accessible text color",
		source: "WCAG 2.2 SC 1.4.3",
		text,
		surface,
		evaluation,
		result: {
			ratio: evaluation.observed,
			minimum: evaluation.threshold,
			pass: evaluation.verdict === "pass",
		},
		candidate:
			evaluation.verdict === "fail"
				? {
						text: alternative,
						evaluation: evaluatePair({ text: alternative, surface }),
						identity: "unknown",
					}
				: undefined,
	};
}

export function Contrast() {
	let field!: HTMLInputElement;
	const [dark, setDark] = createSignal(false);
	const [choice, setChoice] = createSignal<string>();
	const [defaultText, setDefaultText] = createSignal("");
	const text = () => choice() ?? defaultText();
	const [invalid, setInvalid] = createSignal(false);
	const [data, setData] = createSignal<ReturnType<typeof analyze>>();
	const json = createMemo(() => JSON.stringify(data(), null, 2) ?? "");
	const summary = () => {
		const current = data();
		if (!current) return "";
		const { result, text, surface } = current;
		return `${result.pass ? "Lulus" : "Gagal"} · ${result.ratio.toFixed(3)}:1 · ${text} / ${surface}`;
	};
	function run() {
		const valid = /^#[0-9a-fA-F]{6}$/.test(text());
		setInvalid(!valid);
		setData(valid ? analyze(text()) : undefined);
		if (!valid) field.focus();
		return valid;
	}
	function changeTheme(value: boolean) {
		setDark(value);
		applyTheme(value);
		setDefaultText(token("--text"));
		run();
	}
	onMount(() => changeTheme(false));
	return (
		<>
			<div class="view-head">
				<div>
					<h1>Kontras teks</h1>
					<p class="muted">Uji keterbacaan warna teks pada latar tema aktif.</p>
				</div>
				<ThemeSwitch dark={dark()} label="Tema gelap" onChange={changeTheme} />
			</div>
			<section aria-label="Editor kontras" class="editor">
				<div
					id="sample"
					class={css({ color: "var(--sample-color, var(--text))" })}
					style={{ "--sample-color": data()?.text }}
				>
					<b>Aa</b>
					<p>Contoh teks pada latar tema aktif.</p>
				</div>
				<form
					noValidate
					onSubmit={(e) => {
						e.preventDefault();
						run();
					}}
				>
					<TextField
						label="Warna teks"
						ref={(el) => {
							field = el;
						}}
						id="ink"
						pattern="#[0-9a-fA-F]{6}"
						hint="Format HEX, misalnya #336699"
						error={
							invalid() ? "Masukkan # dan enam digit heksadesimal." : undefined
						}
						value={text()}
						onEdit={(value) => {
							setChoice(value);
							setInvalid(false);
							setData(undefined);
						}}
					/>
					<div class="actions">
						<Button type="submit" tone="primary">
							Uji warna
						</Button>
						<Button
							id="reset"
							onClick={() => {
								setChoice(undefined);
								run();
							}}
						>
							Pulihkan
						</Button>
					</div>
					<output for="ink" classList={{ fail: data()?.result.pass === false }}>
						{summary()}
					</output>
					{data()?.candidate && (
						<div>
							<p>
								Pratinjau {data()?.candidate?.text}:{" "}
								{data()?.candidate?.evaluation.observed.toFixed(3)}:1. Kontras
								lulus. Kesesuaian dengan identitas desain belum diketahui.
							</p>
							<Button
								onClick={() => {
									setChoice(suggestInk(token("--surface")));
									run();
									field.focus();
								}}
							>
								Gunakan {suggestInk(token("--surface"))}
							</Button>
						</div>
					)}
				</form>
			</section>
			<Projects
				current={() =>
					run() ? { dark: dark(), text: choice() ?? null } : undefined
				}
				restore={(project) => {
					setChoice(project.text ?? undefined);
					changeTheme(project.dark);
				}}
			/>
			<details>
				<summary>Cara membaca hasil</summary>
				<p>
					WCAG 2.2, kriteria 1.4.3: teks biasa perlu rasio minimal 4,5:1.
					Penilaian memakai angka sebelum pembulatan. Ganti tema untuk memeriksa
					warna yang sama di latar lain. Pulihkan mengembalikan warna bawaan
					tema.
				</p>
			</details>
			<details>
				<summary>Konteks agen</summary>
				<p>
					Data pengujian terakhir. Minta agen meninjau pasangan warna ini dan
					mengusulkan perbaikan.
				</p>
				<pre>{json()}</pre>
				<a
					hidden={!data()}
					href={
						data()
							? `data:application/json;charset=utf-8,${encodeURIComponent(json())}`
							: undefined
					}
					download="xprax-contrast.json"
				>
					Unduh JSON
				</a>
			</details>
		</>
	);
}
