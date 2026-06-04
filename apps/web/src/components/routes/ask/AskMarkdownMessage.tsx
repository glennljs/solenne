import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type AskMarkdownTone = "assistant" | "user";

const toneClasses = {
	assistant: {
		link: "text-sage-dark underline underline-offset-2 transition-colors hover:text-sage",
		code: "bg-surface text-espresso",
		blockquote: "border-espresso-50/25 text-espresso-75",
		tableBorder: "border-oat",
	},
	user: {
		link: "text-white underline underline-offset-2 transition-opacity hover:opacity-80",
		code: "bg-white/15 text-white",
		blockquote: "border-white/35 text-white/85",
		tableBorder: "border-white/30",
	},
} as const;

interface AskMarkdownMessageProps {
	markdown: string;
	tone: AskMarkdownTone;
}

export const AskMarkdownMessage = ({
	markdown,
	tone,
}: AskMarkdownMessageProps) => {
	const classes = toneClasses[tone];

	return (
		<ReactMarkdown
			remarkPlugins={[remarkGfm]}
			components={{
				a: ({ children, href }) => (
					<a
						className={classes.link}
						href={href}
						rel="noreferrer"
						target="_blank"
					>
						{children}
					</a>
				),
				blockquote: ({ children }) => (
					<blockquote
						className={`my-2 border-l-2 pl-3 italic ${classes.blockquote}`}
					>
						{children}
					</blockquote>
				),
				code: ({ children, className }) => {
					const isBlockCode = className?.startsWith("language-");
					return (
						<code
							className={
								isBlockCode
									? className
									: `rounded px-1 py-0.5 font-mono text-xs ${classes.code}`
							}
						>
							{children}
						</code>
					);
				},
				h1: ({ children }) => (
					<h1 className="m-0 text-base font-semibold leading-snug">
						{children}
					</h1>
				),
				h2: ({ children }) => (
					<h2 className="m-0 text-base font-semibold leading-snug">
						{children}
					</h2>
				),
				h3: ({ children }) => (
					<h3 className="m-0 text-sm font-semibold leading-snug">{children}</h3>
				),
				li: ({ children }) => <li className="pl-1">{children}</li>,
				ol: ({ children }) => (
					<ol className="my-1 list-decimal space-y-1 pl-5">{children}</ol>
				),
				p: ({ children }) => <p className="m-0">{children}</p>,
				pre: ({ children }) => (
					<pre className="my-2 overflow-x-auto rounded-lg bg-espresso px-3 py-2 text-xs leading-relaxed text-white">
						{children}
					</pre>
				),
				table: ({ children }) => (
					<div className="my-2 overflow-x-auto">
						<table
							className={`min-w-full border text-left ${classes.tableBorder}`}
						>
							{children}
						</table>
					</div>
				),
				td: ({ children }) => (
					<td className={`border px-2 py-1 ${classes.tableBorder}`}>
						{children}
					</td>
				),
				th: ({ children }) => (
					<th
						className={`border px-2 py-1 font-semibold ${classes.tableBorder}`}
					>
						{children}
					</th>
				),
				ul: ({ children }) => (
					<ul className="my-1 list-disc space-y-1 pl-5">{children}</ul>
				),
			}}
		>
			{markdown}
		</ReactMarkdown>
	);
};
