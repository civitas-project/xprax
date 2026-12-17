import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import solid from "vite-plugin-solid";
import { createStudioApi, studioCapabilities } from "../cli/src/studio-api";

const here = fileURLToPath(new URL(".", import.meta.url));

/**
 * Serve the shared Studio API from the Vite dev server, in-process. The same
 * createStudioApi backs `xprax studio`; there is no second server.
 */
export function studioApi(root: string): Plugin {
	return {
		name: "xprax-studio-api",
		async configureServer(server) {
			const api = await createStudioApi({ root });
			server.httpServer?.once("close", () => api.close());
			server.middlewares.use((request, response, next) => {
				const path = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
				if (!path.startsWith("/api/")) {
					next();
					return;
				}
				const method = request.method ?? "GET";
				const reject = () => {
					response.statusCode = 405;
					response.end("Method not allowed");
				};
				if (path === "/api/result") {
					if (method !== "GET") return reject();
					response.setHeader("content-type", "application/json; charset=utf-8");
					response.setHeader("cache-control", "no-store");
					response.end(JSON.stringify(api.state()));
					return;
				}
				if (path === "/api/capabilities") {
					if (method !== "GET") return reject();
					response.setHeader("content-type", "application/json; charset=utf-8");
					response.setHeader("cache-control", "no-store");
					response.end(JSON.stringify(studioCapabilities));
					return;
				}
				if (path === "/api/events") {
					if (method !== "GET") return reject();
					response.writeHead(200, {
						"content-type": "text/event-stream",
						"cache-control": "no-cache",
						connection: "keep-alive",
					});
					const send = (event: unknown) =>
						response.write(`data: ${JSON.stringify(event)}\n\n`);
					send({
						type: "result",
						generation: api.state().generation,
						state: api.state(),
					});
					const unsubscribe = api.subscribe(send);
					request.on("close", unsubscribe);
					return;
				}
				if (path === "/api/rescan") {
					if (method !== "POST") return reject();
					void api.rescan();
					response.statusCode = 202;
					response.setHeader("content-type", "application/json; charset=utf-8");
					response.end(JSON.stringify({ accepted: true }));
					return;
				}
				response.statusCode = 404;
				response.end("Not found");
			});
		},
	};
}

export default defineConfig({
	root: here,
	plugins: [solid(), studioApi(process.env.XPRAX_STUDIO_ROOT ?? process.cwd())],
	build: { sourcemap: true },
});
