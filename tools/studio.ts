import { resolve } from "node:path";
import { createServer } from "vite";
import solid from "vite-plugin-solid";
import { generateStyles } from "../studio/generate";
import { studioApi } from "../studio/vite.config";

export type DevOptions = {
	/** Project checked by the API; defaults to the current directory. */
	root?: string;
	/** UI source root; defaults to studio/ in this checkout. */
	uiRoot?: string;
	port?: number;
	open?: boolean;
	generate?: boolean;
	cacheDir?: string;
};

export async function createStudio(options: DevOptions = {}) {
	const repo = resolve(import.meta.dir, "..");
	const uiRoot = resolve(options.uiRoot ?? resolve(repo, "studio"));
	const root = resolve(options.root ?? process.cwd());
	if (options.generate !== false) generateStyles(repo);
	const server = await createServer({
		configFile: false,
		root: uiRoot,
		cacheDir: options.cacheDir ?? resolve(repo, "node_modules", ".vite"),
		plugins: [solid(), studioApi(root)],
		server: {
			port: options.port ?? 5173,
			open: options.open ? "/" : undefined,
			// The checked project is never served over HTTP; the API reads it
			// in-process. Vite may only serve the UI and this repository.
			fs: { allow: [repo, uiRoot] },
		},
		build: { sourcemap: true },
	});
	await server.listen();
	const base = server.resolvedUrls?.local[0];
	if (!base) throw Error("Vite did not report a local URL");
	return { server, url: base, stop: () => server.close() };
}

if (import.meta.main) {
	const args = Bun.argv.slice(2);
	const portIndex = args.indexOf("--port");
	const plain = args.filter(
		(arg, index) => !arg.startsWith("--") && args[index - 1] !== "--port",
	);
	const port = portIndex >= 0 ? Number(args[portIndex + 1]) : 5173;
	if (!Number.isInteger(port) || port < 0 || port > 65535)
		throw Error("--port must be an integer from 0 to 65535");
	const studio = await createStudio({
		root: plain[0] ? resolve(plain[0]) : undefined,
		port,
		open: !args.includes("--no-open"),
	});
	console.log(studio.url);
}
