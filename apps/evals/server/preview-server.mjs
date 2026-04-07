import http from "node:http";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { handleApiRequest } from "./api-handler.mjs";
import { DEFAULT_PORT, DIST_ROOT } from "./shared.mjs";

const contentTypes = {
	".css": "text/css; charset=utf-8",
	".html": "text/html; charset=utf-8",
	".js": "application/javascript; charset=utf-8",
	".json": "application/json; charset=utf-8",
	".svg": "image/svg+xml",
};

async function serveFile(response, filePath) {
	try {
		await access(filePath);
		const body = await readFile(filePath);
		response.statusCode = 200;
		response.setHeader(
			"Content-Type",
			contentTypes[path.extname(filePath)] ?? "application/octet-stream",
		);
		response.end(body);
		return true;
	} catch {
		return false;
	}
}

const server = http.createServer(async (request, response) => {
	if (await handleApiRequest(request, response)) {
		return;
	}

	const url = new URL(request.url ?? "/", "http://localhost");
	const pathname = decodeURIComponent(url.pathname);
	const relativePath = pathname.replace(/^\/+/, "");
	const looksLikeAssetRequest = Boolean(path.extname(relativePath));

	if (
		pathname !== "/" &&
		(await serveFile(response, path.join(DIST_ROOT, relativePath)))
	) {
		return;
	}

	if (looksLikeAssetRequest) {
		response.statusCode = 404;
		response.setHeader("Content-Type", "text/plain; charset=utf-8");
		response.end("Not found");
		return;
	}

	const html = await readFile(path.join(DIST_ROOT, "index.html"), "utf8");
	response.statusCode = 200;
	response.setHeader("Content-Type", "text/html; charset=utf-8");
	response.end(html);
});

server.listen(DEFAULT_PORT, () => {
	process.stdout.write(
		`Solenne evals preview server running at http://localhost:${DEFAULT_PORT}\n`,
	);
});
