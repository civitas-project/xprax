import { join } from "node:path";
import { build } from "vite";
import solid from "vite-plugin-solid";
import { generateStyles } from "./generate";

export type StudioBuildOptions = {
	outDir: string;
	root?: string;
	generate?: boolean;
	minify?: boolean | "oxc" | "terser" | "esbuild";
};

/**
 * Build the one Studio UI into `outDir` with fixed asset names so the Bun host
 * can keep an exact whitelist: index.html, app.js and app.css.
 */
export async function buildStudio(options: StudioBuildOptions) {
	const root = options.root ?? join(import.meta.dir, "..");
	if (options.generate !== false) generateStyles(root);
	// A test runner exports NODE_ENV=test, which makes Vite resolve Solid's
	// development export condition. Pin the production build for this call.
	const previous = process.env.NODE_ENV;
	process.env.NODE_ENV = "production";
	try {
		await build({
			configFile: false,
			root: join(root, "studio"),
			base: "/",
			// Do not let a test runner's NODE_ENV leak a development Solid build
			// into the packed CLI.
			mode: "production",
			define: { "process.env.NODE_ENV": JSON.stringify("production") },
			plugins: [solid()],
			logLevel: "warn",
			build: {
				outDir: options.outDir,
				emptyOutDir: true,
				sourcemap: false,
				minify: options.minify ?? "oxc",
				rollupOptions: {
					output: {
						entryFileNames: "app.js",
						chunkFileNames: "app-[hash].js",
						assetFileNames: "app[extname]",
					},
				},
			},
		});
	} finally {
		if (previous === undefined) delete process.env.NODE_ENV;
		else process.env.NODE_ENV = previous;
	}
}
