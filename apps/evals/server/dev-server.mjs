import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import { handleApiRequest } from "./api-handler.mjs";
import { APP_ROOT, DEFAULT_PORT } from "./shared.mjs";

const vite = await createViteServer({
	root: APP_ROOT,
	server: {
		middlewareMode: true,
	},
	appType: "spa",
});

const server = http.createServer(async (request, response) => {
	if (await handleApiRequest(request, response)) {
		return;
	}

	try {
		const url = new URL(request.url ?? "/", "http://localhost");
		const pathname = decodeURIComponent(url.pathname);
		const relativePath = pathname.replace(/^\/+/, "");
		const looksLikeSpaRoute =
			request.method === "GET" &&
			(pathname === "/" ||
				(!path.extname(relativePath) &&
					!pathname.startsWith("/@") &&
					!pathname.startsWith("/src/") &&
					!pathname.startsWith("/node_modules/")));

		if (looksLikeSpaRoute) {
			const template = await readFile(path.join(APP_ROOT, "index.html"), "utf8");
			const html = await vite.transformIndexHtml(pathname, template);
			response.statusCode = 200;
			response.setHeader("Content-Type", "text/html; charset=utf-8");
			response.end(html);
			return;
		}
		vite.middlewares(request, response, () => {
			response.statusCode = 404;
			response.end("Not found");
		});
	} catch (error) {
		vite.ssrFixStacktrace(error);
		response.statusCode = 500;
		response.end(error instanceof Error ? error.stack ?? error.message : "Server error");
	}
});

server.listen(DEFAULT_PORT, () => {
	process.stdout.write(
		`Solenne evals dev server running at http://localhost:${DEFAULT_PORT}\n`,
	);
});
