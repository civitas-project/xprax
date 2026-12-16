import { type JSX, splitProps } from "solid-js";
import { button } from "./theme";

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
