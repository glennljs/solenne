import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const appDir = resolve(scriptDir, "..");
const distDir = resolve(appDir, "dist");
const serverEntryPath = resolve(appDir, "dist-ssr", "entry-server.js");
const templatePath = resolve(distDir, "index.html");

const {
	absoluteUrl,
	getSitemapEntries,
	getStructuredData,
	getSeoMetadata,
	marketingRoutePaths,
	render,
	SITE_NAME,
} = await import(pathToFileURL(serverEntryPath).href);

const template = await readFile(templatePath, "utf8");

function escapeHtml(value) {
	return String(value)
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

function routeOutputPath(pathname) {
	if (pathname === "/") {
		return resolve(distDir, "index.html");
	}

	return resolve(distDir, pathname.slice(1), "index.html");
}

function buildSeoTags(pathname) {
	const seo = getSeoMetadata(pathname);
	const canonicalUrl = absoluteUrl(seo.canonicalPath);
	const imageUrl = absoluteUrl(seo.imagePath);
	const robots = seo.noindex ? "noindex, nofollow" : "index, follow";
	const structuredDataTags = getStructuredData(pathname)
		.map(
			(data) =>
				`<script type="application/ld+json">${serializeJsonLd(data)}</script>`,
		)
		.join("\n\t\t");

	return [
		`<title>${escapeHtml(seo.title)}</title>`,
		`<meta name="description" content="${escapeHtml(seo.description)}" />`,
		`<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
		`<meta name="robots" content="${robots}" />`,
		`<meta property="og:type" content="${escapeHtml(seo.type)}" />`,
		`<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
		`<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
		`<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
		`<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
		`<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
		`<meta name="twitter:card" content="summary_large_image" />`,
		`<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`,
		`<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`,
		`<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
		structuredDataTags,
	].join("\n\t\t");
}

function serializeJsonLd(value) {
	return JSON.stringify(value).replaceAll("<", "\\u003c");
}

function replaceSeoTags(html, pathname) {
	const seoTags = buildSeoTags(pathname);
	const withoutTitle = html.replace(/<title>[\s\S]*?<\/title>\s*/i, "");
	const withoutDescription = withoutTitle.replace(
		/<meta\s+name=["']description["'][^>]*>\s*/i,
		"",
	);

	return withoutDescription.replace("</head>", `\t\t${seoTags}\n\t</head>`);
}

function injectAppHtml(html, appHtml) {
	return html.replace(
		/<div id="root"><\/div>/,
		`<div id="root">${appHtml}</div>`,
	);
}

for (const pathname of marketingRoutePaths) {
	const appHtml = render(pathname);
	const outputHtml = injectAppHtml(replaceSeoTags(template, pathname), appHtml);
	const outputPath = routeOutputPath(pathname);

	await mkdir(dirname(outputPath), { recursive: true });
	await writeFile(outputPath, outputHtml);
	console.log(`Pre-rendered ${pathname} -> ${outputPath}`);
}

// 404 page: "/404" is intentionally not a known route, so App renders the
// NotFoundPage and the SEO layer emits noindex metadata. Netlify serves this
// file with a real HTTP 404 for any unmatched path.
const notFoundPathname = "/404";
const notFoundHtml = injectAppHtml(
	replaceSeoTags(template, notFoundPathname),
	render(notFoundPathname),
);
const notFoundOutputPath = resolve(distDir, "404.html");
await writeFile(notFoundOutputPath, notFoundHtml);
console.log(`Pre-rendered ${notFoundPathname} -> ${notFoundOutputPath}`);

// Sitemap: generated from the same route list as the prerender, so it can
// never drift from the pages that actually exist. Blog posts carry <lastmod>
// from their published/updated date; static pages omit it.
const sitemapEntries = getSitemapEntries();
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
	.map(({ loc, lastmod }) => {
		const lastmodTag = lastmod
			? `\n\t\t<lastmod>${escapeHtml(lastmod)}</lastmod>`
			: "";
		return `\t<url>\n\t\t<loc>${escapeHtml(loc)}</loc>${lastmodTag}\n\t</url>`;
	})
	.join("\n")}
</urlset>
`;
const sitemapOutputPath = resolve(distDir, "sitemap.xml");
await writeFile(sitemapOutputPath, sitemapXml);
console.log(
	`Generated sitemap (${sitemapEntries.length} URLs) -> ${sitemapOutputPath}`,
);
