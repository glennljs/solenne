import DOMPurify, { type Config } from "dompurify";
import { Eye, EyeOff } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

type EmailBodyViewerProps = {
	normalizedHtml?: string;
	normalizedText?: string;
	highlight?: string;
};

const HIGHLIGHT_ID = "solenne-highlight";

const SANITIZE_CONFIG: Config = {
	FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "link", "meta"],
	FORBID_ATTR: [
		"onload",
		"onerror",
		"onclick",
		"onmouseover",
		"onmouseenter",
		"onmouseleave",
		"onfocus",
		"onblur",
		"onchange",
		"onsubmit",
		"formaction",
	],
	ALLOW_DATA_ATTR: false,
	ADD_ATTR: ["target", "rel"],
	RETURN_TRUSTED_TYPE: false,
};

const highlightText = (root: DocumentFragment | Element, needle: string) => {
	const trimmed = needle.trim();
	if (!trimmed) return false;

	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
	let node = walker.nextNode() as Text | null;
	while (node) {
		const text = node.nodeValue ?? "";
		const index = text.indexOf(trimmed);
		if (index !== -1) {
			const before = text.slice(0, index);
			const match = text.slice(index, index + trimmed.length);
			const after = text.slice(index + trimmed.length);
			const parent = node.parentNode;
			if (!parent) return false;
			const mark = document.createElement("mark");
			mark.id = HIGHLIGHT_ID;
			mark.style.backgroundColor = "rgb(255, 235, 130)";
			mark.style.padding = "1px 2px";
			mark.style.borderRadius = "2px";
			mark.textContent = match;
			if (before) parent.insertBefore(document.createTextNode(before), node);
			parent.insertBefore(mark, node);
			if (after) parent.insertBefore(document.createTextNode(after), node);
			parent.removeChild(node);
			return true;
		}
		node = walker.nextNode() as Text | null;
	}
	return false;
};

const rewriteImages = (root: Element, blocked: boolean) => {
	const images = root.querySelectorAll("img");
	images.forEach((img) => {
		if (blocked) {
			const original = img.getAttribute("src");
			if (original && !img.hasAttribute("data-solenne-original-src")) {
				img.setAttribute("data-solenne-original-src", original);
			}
			img.removeAttribute("src");
			img.removeAttribute("srcset");
		} else {
			const original = img.getAttribute("data-solenne-original-src");
			if (original) {
				img.setAttribute("src", original);
			}
		}
	});
};

const rewriteLinks = (root: Element) => {
	const links = root.querySelectorAll("a");
	links.forEach((link) => {
		link.setAttribute("target", "_blank");
		link.setAttribute("rel", "noopener noreferrer");
	});
};

export const EmailBodyViewer = ({
	normalizedHtml,
	normalizedText,
	highlight,
}: EmailBodyViewerProps) => {
	const hostRef = useRef<HTMLDivElement | null>(null);
	const shadowRef = useRef<ShadowRoot | null>(null);
	const [showImages, setShowImages] = useState(false);
	const hasExternalImages = useMemo(
		() => Boolean(normalizedHtml && /<img\b/i.test(normalizedHtml)),
		[normalizedHtml],
	);

	const mode: "html" | "text" = normalizedHtml ? "html" : "text";

	useEffect(() => {
		const host = hostRef.current;
		if (!host) return;
		if (!shadowRef.current) {
			shadowRef.current = host.attachShadow({ mode: "open" });
		}
		const shadow = shadowRef.current;

		// Reset shadow content.
		shadow.innerHTML = "";

		const wrapper = document.createElement("div");
		wrapper.className = "solenne-email-body";

		const styles = document.createElement("style");
		styles.textContent = `
			:host { display: block; }
			.solenne-email-body {
				font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
				font-size: 14px;
				line-height: 1.55;
				color: #2a2623;
				word-break: break-word;
				overflow-wrap: anywhere;
			}
			.solenne-email-body img { max-width: 100%; height: auto; }
			.solenne-email-body a { color: #3c7a5e; }
			.solenne-email-body pre {
				white-space: pre-wrap;
				font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
				font-size: 13px;
				margin: 0;
			}
			.solenne-email-body blockquote {
				border-left: 3px solid #d8d4cf;
				margin: 8px 0;
				padding-left: 12px;
				color: #6b6560;
			}
			.solenne-email-body table { border-collapse: collapse; max-width: 100%; }
			.solenne-email-body p { margin: 0 0 8px 0; }
			.solenne-email-body p:last-child { margin-bottom: 0; }
			mark { background-color: rgb(255, 235, 130); padding: 1px 2px; border-radius: 2px; }
		`;
		shadow.appendChild(styles);

		if (mode === "html" && normalizedHtml) {
			const sanitized = DOMPurify.sanitize(
				normalizedHtml,
				SANITIZE_CONFIG,
			) as string;
			const template = document.createElement("template");
			template.innerHTML = sanitized;
			rewriteImages(template.content as unknown as Element, !showImages);
			rewriteLinks(template.content as unknown as Element);
			if (highlight) {
				highlightText(template.content, highlight);
			}
			wrapper.appendChild(template.content);
		} else {
			const pre = document.createElement("pre");
			pre.textContent = normalizedText ?? "";
			if (highlight) {
				highlightText(pre, highlight);
			}
			wrapper.appendChild(pre);
		}

		shadow.appendChild(wrapper);

		if (highlight) {
			const mark = shadow.getElementById(HIGHLIGHT_ID);
			if (mark) {
				mark.scrollIntoView({ behavior: "auto", block: "center" });
			}
		}
	}, [mode, normalizedHtml, normalizedText, highlight, showImages]);

	return (
		<div className="space-y-3">
			{mode === "html" && hasExternalImages ? (
				<div className="flex items-center justify-between gap-3 rounded-lg border border-oat bg-oat-light/40 px-3 py-2">
					<p className="m-0 text-xs text-espresso-50">
						{showImages
							? "Images are visible in this email."
							: "Images are hidden to protect your privacy."}
					</p>
					<button
						type="button"
						onClick={() => setShowImages((v) => !v)}
						className="inline-flex items-center gap-1.5 rounded-md border border-oat bg-surface px-2.5 py-1 text-xs font-medium text-espresso-75 transition-colors hover:bg-oat-light"
					>
						{showImages ? (
							<>
								<EyeOff className="h-3 w-3" /> Hide images
							</>
						) : (
							<>
								<Eye className="h-3 w-3" /> Show images
							</>
						)}
					</button>
				</div>
			) : null}
			<div
				ref={hostRef}
				className="rounded-xl border border-oat bg-surface px-5 py-4"
			/>
		</div>
	);
};
