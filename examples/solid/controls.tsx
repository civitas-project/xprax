import { type JSX, splitProps } from "solid-js";
import { button } from "./theme";
export function TextField(props: {
	id: string;
	label: string;
	hint: string;
	error?: string;
	value: string;
	pattern?: string;
	ref: (field: HTMLInputElement) => void;
	onEdit: (value: string) => void;
}) {
	const hint = `${props.id}-hint`,
		error = `${props.id}-error`;
	return (
		<>
			<label for={props.id}>{props.label}</label>
			<input
				class="field"
				id={props.id}
				ref={props.ref}
				required
				spellcheck={false}
				pattern={props.pattern}
				aria-describedby={`${hint} ${error}`}
				aria-invalid={props.error ? true : undefined}
				value={props.value}
				onInput={(e) => props.onEdit(e.currentTarget.value)}
			/>
			<small id={hint}>{props.hint}</small>
			<div id={error} role="alert">
				{props.error}
			</div>
		</>
	);
}

type Props = Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, "class"> & {
	tone?: "primary" | "plain" | "danger";
};
export function Button(props: Props) {
	const [local, rest] = splitProps(props, ["tone", "type"]);
	return (
		<button
			type={local.type ?? "button"}
			class={button({ tone: local.tone ?? "plain" })}
			{...rest}
		/>
	);
}

export function ThemeSwitch(props: {
	dark: boolean;
	label: string;
	onChange: (dark: boolean) => void;
}) {
	return (
		<label>
			<input
				id="dark"
				type="checkbox"
				checked={props.dark}
				onChange={(e) => props.onChange(e.currentTarget.checked)}
			/>{" "}
			{props.label}
		</label>
	);
}
