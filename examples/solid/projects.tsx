import { createSignal } from "solid-js";
import { Button, TextField } from "./controls";

type Draft = { dark: boolean; text: string | null };
const key = "xprax.studio.v1";
function validName(value: unknown): value is string {
	return (
		typeof value === "string" &&
		value.length > 0 &&
		value.length <= 80 &&
		value === value.trim() &&
		!/[\r\n]/.test(value)
	);
}
function parse(raw: string | null): Draft & { name: string } {
	if (!raw || raw.length > 2048) throw Error("Invalid project size");
	const data = JSON.parse(raw);
	// Flat backups must contain exactly four keys, including repeated keys discarded by JSON.parse.
	const fields = raw.replace(/"(?:[^"\\]|\\.)*"/g, "").split(":").length - 1;
	if (
		fields !== 4 ||
		data?.version !== 1 ||
		Object.keys(data).length !== 4 ||
		!validName(data.name) ||
		typeof data.dark !== "boolean" ||
		!(
			data.text === null ||
			(typeof data.text === "string" && /^#[\da-f]{6}$/i.test(data.text))
		)
	)
		throw Error("Invalid project");
	return data;
}

export function Projects(props: {
	current: () => Draft | undefined;
	restore: (draft: Draft) => void;
}) {
	let field!: HTMLInputElement, area!: HTMLTextAreaElement;
	const [name, setName] = createSignal("");
	const [error, setError] = createSignal("");
	const [invalid, setInvalid] = createSignal(false);
	const [status, setStatus] = createSignal("");
	function save(backup: boolean) {
		setStatus("");
		if (!validName(name().trim())) {
			setError("Masukkan nama sepanjang 1–80 karakter.");
			field.focus();
			return;
		}
		const draft = props.current();
		if (!draft) return;
		const raw = JSON.stringify({ version: 1, name: name().trim(), ...draft });
		if (backup) {
			area.value = raw;
			setInvalid(false);
			area.focus();
			area.select();
			setStatus("Salin JSON ini ke berkas lokal.");
			return;
		}
		try {
			localStorage.setItem(key, raw);
			setStatus(`Tersimpan: ${name()}.`);
		} catch {
			setStatus("Tidak dapat menyimpan. Buat cadangan JSON.");
		}
	}
	function open(backup: boolean) {
		let project: ReturnType<typeof parse>;
		try {
			project = parse(backup ? area.value : localStorage.getItem(key));
		} catch {
			if (backup) {
				setStatus("");
				setInvalid(true);
				area.focus();
			} else setStatus("Simpanan tidak tersedia atau rusak.");
			return;
		}
		setError("");
		if (backup) setInvalid(false);
		setName(project.name);
		props.restore(project);
		setStatus(`Dibuka: ${project.name}.`);
	}
	return (
		<details>
			<summary>Proyek lokal</summary>
			<form
				noValidate
				onSubmit={(e) => {
					e.preventDefault();
					save(false);
				}}
			>
				<TextField
					id="project"
					ref={(el) => {
						field = el;
					}}
					label="Nama proyek"
					hint="Simpan menimpa satu slot lokal. Membuka proyek mengganti draf."
					value={name()}
					error={error()}
					onEdit={(value) => {
						setName(value);
						setError("");
						setStatus("");
					}}
				/>
				<div class="actions">
					<Button type="submit">Simpan</Button>
					<Button onClick={() => open(false)}>Buka simpanan</Button>
				</div>
				<label for="backup">Cadangan JSON</label>
				<textarea
					id="backup"
					class="field"
					ref={area}
					rows={4}
					spellcheck={false}
					aria-invalid={invalid() || undefined}
					aria-describedby="backup-error"
					onInput={() => {
						setInvalid(false);
						setStatus("");
					}}
				/>
				<div id="backup-error" role="alert">
					{invalid() && "Cadangan JSON tidak valid."}
				</div>
				<div class="actions">
					<Button onClick={() => save(true)}>Buat cadangan</Button>
					<Button onClick={() => open(true)}>Buka cadangan</Button>
				</div>
				<p id="project-status" role="status">
					{status()}
				</p>
			</form>
		</details>
	);
}
