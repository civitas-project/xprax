import { resolve } from "../../packages/tokens";
import { cva } from "../../styled-system/css";
import dark from "../../themes/dark.json";
import light from "../../themes/light.json";

const style = document.createElement("style");
document.head.append(style);
export function applyTheme(isDark: boolean) {
	style.textContent = resolve(isDark ? dark : light);
}
export const button = cva({
	base: {
		font: "inherit",
		cursor: "pointer",
		border: "1px solid",
		borderRadius: "0.5rem",
		padding: "0.6em 0.9em",
		maxWidth: "100%",
		_disabled: { cursor: "default", textDecoration: "line-through" },
	},
	variants: {
		tone: {
			plain: { bg: "surface", color: "text" },
			primary: { bg: "focus", color: "surface" },
			danger: { bg: "danger", color: "onDanger" },
		},
	},
});
