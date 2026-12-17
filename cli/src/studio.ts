import { existsSync } from "node:fs";
import { join } from "node:path";
import {
	createStudioApi,
	type StudioEvent,
	studioCapabilities,
} from "./studio-api";

export type StudioOptions = {
	root: string;
	port?: number;
	open?: boolean;
	opener?: (url: string) => boolean | undefined;
	/** Override the built UI directory (defaults to ./assets next to this file). */
	assets?: string;
};

/** Exactly the files the Studio build emits. Nothing else is served. */
const assets = ["index.html", "app.js", "app.css"];

function openBrowser(url: string) {
	const [command, args] =
		process.platform === "darwin"
			? ["open", [url]]
			: process.platform === "win32"
				? ["cmd", ["/c", "start", "", url]]
				: ["xdg-open", [url]];
	try {
		const child = Bun.spawn([command, ...args], {
			stdout: "ignore",
			stderr: "ignore",
			stdin: "ignore",
		});
		child.unref();
		return true;
	} catch {
		return false;
	}
}

function assetDirectory(option?: string) {
	if (option) return option;
	const beside = join(import.meta.dir, "assets");
	if (existsSync(beside)) return beside;
	// Running from cli/src in a checkout: use the last built UI.
	return join(import.meta.dir, "..", "dist", "assets");
}

export async function startStudio(options: StudioOptions) {
	const api = await createStudioApi({ root: options.root });
	const directory = assetDirectory(options.assets);

	const serve = (port: number) =>
		Bun.serve({
			hostname: "127.0.0.1",
			port,
			fetch: async (request) => {
				const url = new URL(request.url);
				const raw = url.pathname;
				let path: string;
				try {
					path = decodeURIComponent(raw);
				} catch {
					return new Response("Not found", { status: 404 });
				}
				if (
					path.includes("..") ||
					path.includes("\\") ||
					path.includes("\0") ||
					/%2e|%2f|%5c/i.test(raw)
				)
					return new Response("Not found", { status: 404 });
				if (path === "/api/result") {
					if (request.method !== "GET")
						return new Response("Method not allowed", { status: 405 });
					return Response.json(api.state(), {
						headers: { "cache-control": "no-store" },
					});
				}
				if (path === "/api/capabilities") {
					if (request.method !== "GET")
						return new Response("Method not allowed", { status: 405 });
					return Response.json(studioCapabilities, {
						headers: { "cache-control": "no-store" },
					});
				}
				if (path === "/api/events") {
					if (request.method !== "GET")
						return new Response("Method not allowed", { status: 405 });
					let unsubscribe: (() => void) | undefined;
					const stream = new ReadableStream({
						start(controller) {
							const encoder = new TextEncoder();
							const send = (event: StudioEvent) =>
								controller.enqueue(
									encoder.encode(`data: ${JSON.stringify(event)}\n\n`),
								);
							send({
								type: "result",
								generation: api.state().generation,
								state: api.state(),
							});
							unsubscribe = api.subscribe(send);
							request.signal.addEventListener("abort", () => unsubscribe?.());
						},
						cancel() {
							unsubscribe?.();
						},
					});
					return new Response(stream, {
						headers: {
							"content-type": "text/event-stream",
							"cache-control": "no-cache",
							connection: "keep-alive",
						},
					});
				}
				if (path === "/api/rescan") {
					if (request.method !== "POST")
						return new Response("Method not allowed", { status: 405 });
					void api.rescan();
					return Response.json({ accepted: true }, { status: 202 });
				}
				if (request.method !== "GET")
					return new Response("Method not allowed", { status: 405 });
				const name = path === "/" ? "index.html" : path.slice(1);
				if (!assets.includes(name))
					return new Response("Not found", { status: 404 });
				const file = Bun.file(join(directory, name));
				if (!(await file.exists()))
					return new Response("Not found", { status: 404 });
				return new Response(file);
			},
		});
	const server = (() => {
		try {
			return serve(options.port ?? 0);
		} catch {
			return serve(0);
		}
	})();
	const url = `http://127.0.0.1:${server.port}/`;
	if (options.open) {
		let opened: boolean | undefined = true;
		try {
			opened = (options.opener ?? openBrowser)(url);
		} catch {
			opened = false;
		}
		if (opened === false)
			console.error(`xprax studio: could not open a browser; visit ${url}`);
	}
	return {
		url,
		port: server.port,
		server,
		stop: async () => {
			api.close();
			server.stop(true);
		},
		stats: () => api.stats(),
	};
}
