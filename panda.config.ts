import { defineConfig } from "@pandacss/dev";
export default defineConfig({
	include: ["./examples/solid/**/*.{ts,tsx}", "./studio/**/*.{ts,tsx}"],
	preflight: false,
	presets: ["@pandacss/preset-base"],
	theme: {
		semanticTokens: {
			colors: {
				surface: { value: "var(--surface)" },
				text: { value: "var(--text)" },
				focus: { value: "var(--focus)" },
				danger: { value: "var(--danger)" },
				onDanger: { value: "var(--on-danger)" },
			},
			spacing: { space: { value: "var(--space)" } },
		},
	},
	globalCss: {
		body: {
			bg: "surface",
			color: "text",
			font: "1rem / 1.5 system-ui",
			overflowWrap: "anywhere",
		},
		":focus-visible": {
			outline: "3px solid var(--focus)",
			outlineOffset: "3px",
		},
	},
});
