const NAV_GROUPS = [
	{
		label: "Start here",
		pages: ["index", "product", "journeys", "features"],
	},
	{
		label: "System",
		pages: ["architecture", "data-model", "backend", "ingestion-ai", "assistant"],
	},
	{
		label: "Product surfaces",
		pages: ["web", "mobile", "marketing"],
	},
	{
		label: "Platform capabilities",
		pages: ["billing", "notifications", "packages"],
	},
	{
		label: "Delivery",
		pages: ["testing-evals", "operations", "security-privacy", "onboarding"],
	},
	{
		label: "Planning & reference",
		pages: ["roadmap", "decisions", "reference", "coverage"],
	},
];

const PAGES = {
	index: {
		title: "Wiki home",
		file: "index.html",
		group: "Start here",
		summary: "The concise orientation, product snapshot, and recommended reading paths.",
		keywords: "overview start orientation solenne household operations",
	},
	product: {
		title: "Product foundations",
		file: "product.html",
		group: "Start here",
		summary: "Vision, customers, jobs, positioning, principles, boundaries, and language.",
		keywords: "vision customers parents caregivers positioning principles glossary",
	},
	journeys: {
		title: "User journeys",
		file: "journeys.html",
		group: "Start here",
		summary: "End-to-end flows from acquisition and onboarding through extraction, planning, and account exit.",
		keywords: "onboarding email calendar invite paywall deletion flow journey",
	},
	features: {
		title: "Feature catalog",
		file: "features.html",
		group: "Start here",
		summary: "Code-backed catalog of current, partial, internal, and planned capabilities.",
		keywords: "features shipped current status matrix inbox calendar settings",
	},
	architecture: {
		title: "System architecture",
		file: "architecture.html",
		group: "System",
		summary: "Monorepo boundaries, runtime topology, dependencies, data flows, and design constraints.",
		keywords: "architecture monorepo convex react expo vite netlify topology",
	},
	"data-model": {
		title: "Data model",
		file: "data-model.html",
		group: "System",
		summary: "Convex table catalog, relationships, lifecycles, indexes, and invariants.",
		keywords: "schema tables data model households messages items billing notifications",
	},
	backend: {
		title: "Backend reference",
		file: "backend.html",
		group: "System",
		summary: "Convex modules, public and internal APIs, HTTP routes, crons, migrations, and authorization.",
		keywords: "convex queries mutations actions http crons migrations authorization",
	},
	"ingestion-ai": {
		title: "Email & AI ingestion",
		file: "ingestion-ai.html",
		group: "System",
		summary: "Inbound email, recursion protection, attachments, extraction, review, metering, and failure states.",
		keywords: "resend email extraction openrouter attachments candidates review pipeline",
	},
	assistant: {
		title: "Sol & quick create",
		file: "assistant.html",
		group: "System",
		summary: "Conversational assistant, tool model, proposals, confirmation safety, and natural-language capture.",
		keywords: "sol assistant agent quick create proposal confirmation openrouter",
	},
	web: {
		title: "Web application",
		file: "web.html",
		group: "Product surfaces",
		summary: "Routes, shell, features, state integration, accessibility, analytics, and tests for apps/web.",
		keywords: "web react tanstack router inbox calendar settings auth",
	},
	mobile: {
		title: "Mobile application",
		file: "mobile.html",
		group: "Product surfaces",
		summary: "Expo Router structure, native UX, deep links, push, widgets, billing, and release configuration.",
		keywords: "mobile expo ios android widget push native app store",
	},
	marketing: {
		title: "Marketing site",
		file: "marketing.html",
		group: "Product surfaces",
		summary: "Public routes, messaging, SEO, blog, prerender pipeline, analytics, legal, and deployment.",
		keywords: "marketing seo blog netlify prerender pricing legal posthog meta",
	},
	billing: {
		title: "Billing & entitlements",
		file: "billing.html",
		group: "Platform capabilities",
		summary: "RevenueCat, Stripe, plans, trials, caps, access states, webhooks, metrics, and rollout controls.",
		keywords: "billing revenuecat stripe subscriptions trial caps entitlement paywall",
	},
	notifications: {
		title: "Notifications",
		file: "notifications.html",
		group: "Platform capabilities",
		summary: "Email and push event model, preferences, scheduling, coalescing, templates, and delivery state.",
		keywords: "notifications email push resend expo reminders digest assignment",
	},
	packages: {
		title: "Shared packages",
		file: "packages.html",
		group: "Platform capabilities",
		summary: "Contracts and ownership for analytics, calendar, items, planning, recurrence, timezones, UI, and extraction core.",
		keywords: "packages shared ui calendar items planning recurrence analytics constants",
	},
	"testing-evals": {
		title: "Testing & evaluations",
		file: "testing-evals.html",
		group: "Delivery",
		summary: "Test pyramid, coverage gates, resilience suite, email/NL/assistant evals, and local dashboard.",
		keywords: "tests vitest jest coverage evals llm scoring fixtures resilience",
	},
	operations: {
		title: "Operations & delivery",
		file: "operations.html",
		group: "Delivery",
		summary: "Environments, configuration, deployments, CI, observability, release controls, and runbooks.",
		keywords: "operations env deploy github actions netlify eas convex posthog alerts",
	},
	"security-privacy": {
		title: "Security & privacy",
		file: "security-privacy.html",
		group: "Delivery",
		summary: "Trust boundaries, auth, tenancy, content handling, AI privacy, retention, deletion, and legal constraints.",
		keywords: "security privacy auth tenancy deletion retention children ai legal",
	},
	onboarding: {
		title: "Developer onboarding",
		file: "onboarding.html",
		group: "Delivery",
		summary: "A practical first-day guide, setup sequence, mental model, change workflow, and common traps.",
		keywords: "developer onboarding setup commands first day workflow contribution",
	},
	roadmap: {
		title: "Roadmap & open work",
		file: "roadmap.html",
		group: "Planning & reference",
		summary: "Planned features, dated product gaps, launch gates, speculative ideas, and status caveats.",
		keywords: "roadmap planned backlog gaps ideas ics share caregiver capture",
	},
	decisions: {
		title: "Decision register",
		file: "decisions.html",
		group: "Planning & reference",
		summary: "Product and engineering decisions recovered from code, guidance, and active plans.",
		keywords: "decisions rationale tradeoffs adr principles backward compatibility",
	},
	reference: {
		title: "Reference",
		file: "reference.html",
		group: "Planning & reference",
		summary: "Commands, environment variables, domain enums, routes, function modules, glossary, and troubleshooting.",
		keywords: "reference commands env vars routes enums glossary troubleshooting api",
	},
	coverage: {
		title: "Coverage ledger",
		file: "coverage.html",
		group: "Planning & reference",
		summary: "Repository-wide source map, omissions policy, known inconsistencies, and wiki maintenance contract.",
		keywords: "coverage audit sources files docs completeness maintenance",
	},
};

const currentPageId = document.body.dataset.page || "index";

const escapeHtml = (value) =>
	value.replace(/[&<>"]/g, (character) => {
		const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
		return entities[character];
	});

const renderSidebar = () => {
	const sidebar = document.querySelector("[data-wiki-nav]");
	if (!sidebar) return;

	sidebar.classList.add("wiki-sidebar");
	sidebar.innerHTML = `
		<a class="brand-lockup" href="index.html" aria-label="Solenne wiki home">
			<span class="brand-mark" aria-hidden="true">S</span>
			<span><span class="brand-name">Solenne</span><span class="brand-subtitle">System atlas</span></span>
		</a>
		<button class="sidebar-search" type="button" data-open-search>
			<span class="sidebar-search-label"><span class="search-glyph" aria-hidden="true"></span>Search the wiki</span>
			<kbd>/</kbd>
		</button>
		<nav aria-label="Wiki sections">
			${NAV_GROUPS.map(
				(group) => `
				<section class="nav-group">
					<h2 class="nav-group-label">${escapeHtml(group.label)}</h2>
					<ul class="nav-list">
						${group.pages
							.map((id) => {
								const page = PAGES[id];
								return `<li><a class="nav-link" href="${page.file}"${
									id === currentPageId ? ' aria-current="page"' : ""
								}>${escapeHtml(page.title)}</a></li>`;
							})
							.join("")}
					</ul>
				</section>`,
			)
				.join("")}
		</nav>
		<div class="sidebar-foot"><strong>Repository snapshot</strong><br>Audited 11 July 2026<br>Code-backed behavior wins over historical plans.</div>
	`;
};

const renderTopbar = () => {
	const topbar = document.querySelector("[data-wiki-topbar]");
	if (!topbar) return;
	topbar.classList.add("wiki-topbar");
	topbar.innerHTML = `
		<button class="topbar-button" type="button" data-menu-toggle aria-label="Open wiki navigation" aria-expanded="false"><span class="menu-glyph" aria-hidden="true"></span></button>
		<a class="topbar-title" href="index.html">Solenne wiki</a>
		<button class="topbar-button" type="button" data-open-search aria-label="Search wiki"><span class="search-glyph" aria-hidden="true"></span></button>
	`;
};

const slugify = (value) =>
	value
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/(^-|-$)/g, "");

const renderToc = () => {
	const toc = document.querySelector("[data-wiki-toc]");
	const headings = [...document.querySelectorAll("main h2, main h3")];
	if (!toc || headings.length === 0) return;

	toc.classList.add("wiki-toc");
	const usedIds = new Set();
	for (const heading of headings) {
		let id = heading.id || slugify(heading.textContent || "section");
		let uniqueId = id;
		let suffix = 2;
		while (usedIds.has(uniqueId)) {
			uniqueId = `${id}-${suffix}`;
			suffix += 1;
		}
		heading.id = uniqueId;
		usedIds.add(uniqueId);
	}

	toc.innerHTML = `
		<p class="toc-label">On this page</p>
		<ol class="toc-list">
			${headings
				.map(
					(heading) =>
						`<li class="is-${heading.tagName.toLowerCase()}"><a href="#${heading.id}">${escapeHtml(
							heading.textContent || "",
						)}</a></li>`,
				)
				.join("")}
		</ol>
	`;

	if (!("IntersectionObserver" in window)) return;
	const links = new Map(
		[...toc.querySelectorAll("a")].map((link) => [link.getAttribute("href")?.slice(1), link]),
	);
	const observer = new IntersectionObserver(
		(entries) => {
			const visible = entries
				.filter((entry) => entry.isIntersecting)
				.sort((left, right) => left.boundingClientRect.top - right.boundingClientRect.top)[0];
			if (!visible) return;
			for (const link of links.values()) link.classList.remove("active");
			links.get(visible.target.id)?.classList.add("active");
		},
		{ rootMargin: "-10% 0px -78% 0px", threshold: [0, 1] },
	);
	for (const heading of headings) observer.observe(heading);
};

const renderSearchDialog = () => {
	const dialog = document.createElement("dialog");
	dialog.className = "search-dialog";
	dialog.setAttribute("aria-label", "Search the Solenne wiki");
	dialog.innerHTML = `
		<div class="search-head">
			<span class="search-glyph" aria-hidden="true"></span>
			<input class="search-input" type="search" autocomplete="off" spellcheck="false" placeholder="Search pages, systems, or features…" aria-label="Search query">
			<button class="search-close" type="button">Esc</button>
		</div>
		<div class="search-results" role="listbox"></div>
	`;
	document.body.append(dialog);

	const input = dialog.querySelector(".search-input");
	const results = dialog.querySelector(".search-results");
	const closeButton = dialog.querySelector(".search-close");
	const pageEntries = Object.entries(PAGES);

	const renderResults = (query = "") => {
		const normalized = query.toLowerCase().trim();
		const matches = pageEntries.filter(([, page]) => {
			const haystack = `${page.title} ${page.group} ${page.summary} ${page.keywords}`.toLowerCase();
			return normalized.length === 0 || normalized.split(/\s+/).every((term) => haystack.includes(term));
		});
		results.innerHTML = matches.length
			? matches
					.map(
						([id, page]) => `
						<a class="search-result" href="${page.file}" role="option"${id === currentPageId ? ' aria-current="page"' : ""}>
							<span class="search-result-group">${escapeHtml(page.group)}</span>
							<span class="search-result-title">${escapeHtml(page.title)}</span>
							<span class="search-result-summary">${escapeHtml(page.summary)}</span>
						</a>`,
					)
					.join("")
			: '<div class="search-empty">No matching wiki page. Try a product area or repository name.</div>';
	};

	const open = () => {
		renderResults("");
		dialog.showModal();
		window.setTimeout(() => input.focus(), 0);
	};
	const close = () => dialog.close();

	for (const button of document.querySelectorAll("[data-open-search]")) {
		button.addEventListener("click", open);
	}
	closeButton.addEventListener("click", close);
	input.addEventListener("input", () => renderResults(input.value));
	dialog.addEventListener("click", (event) => {
		if (event.target === dialog) close();
	});
	dialog.addEventListener("keydown", (event) => {
		if (event.key === "Escape") {
			event.preventDefault();
			close();
			return;
		}
		if (event.key === "ArrowDown") {
			event.preventDefault();
			results.querySelector("a")?.focus();
		}
	});
	dialog.addEventListener("cancel", (event) => {
		event.preventDefault();
		close();
	});
	document.addEventListener("keydown", (event) => {
		const target = event.target;
		const isTyping = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
		if (event.key === "/" && !isTyping && !dialog.open) {
			event.preventDefault();
			open();
		}
	});
};

const setupMobileNav = () => {
	const toggle = document.querySelector("[data-menu-toggle]");
	if (!toggle) return;
	const scrim = document.createElement("button");
	scrim.className = "nav-scrim";
	scrim.type = "button";
	scrim.setAttribute("aria-label", "Close wiki navigation");
	document.body.append(scrim);

	const setOpen = (open) => {
		document.body.classList.toggle("nav-open", open);
		toggle.setAttribute("aria-expanded", String(open));
	};
	toggle.addEventListener("click", () => setOpen(!document.body.classList.contains("nav-open")));
	scrim.addEventListener("click", () => setOpen(false));
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && document.body.classList.contains("nav-open")) setOpen(false);
	});
};

const renderPageFooter = () => {
	const footer = document.querySelector("[data-page-footer]");
	if (!footer) return;
	const ordered = NAV_GROUPS.flatMap((group) => group.pages);
	const index = ordered.indexOf(currentPageId);
	const previousId = ordered[index - 1];
	const nextId = ordered[index + 1];
	footer.classList.add("page-footer");
	footer.innerHTML = `
		${
			previousId
				? `<a href="${PAGES[previousId].file}"><small>Previous</small><strong>← ${escapeHtml(PAGES[previousId].title)}</strong></a>`
				: '<span aria-hidden="true"></span>'
		}
		${
			nextId
				? `<a href="${PAGES[nextId].file}"><small>Next</small><strong>${escapeHtml(PAGES[nextId].title)} →</strong></a>`
				: '<a href="index.html"><small>Return</small><strong>Wiki home →</strong></a>'
		}
	`;
};

renderSidebar();
renderTopbar();
renderToc();
renderSearchDialog();
setupMobileNav();
renderPageFooter();
