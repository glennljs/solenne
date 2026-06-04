import type { ReactNode } from "react";
import { Linking, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

type Tone = "user" | "assistant";

type AskMarkdownMessageProps = {
	markdown: string;
	tone: Tone;
};

// Single swap-point for assistant/user message rendering. v1 ships a small,
// dependency-free GFM-ish renderer (paragraphs, bullet/numbered lists, inline
// **bold**, *italic*, `code`, and [links](url)) tuned for the short, conversational
// replies the assistant produces. Anything fancier (tables, blockquotes, headings)
// degrades to readable plain text. Swap the internals here if we ever adopt a full
// markdown library.
const INLINE_RE =
	/(\*\*([^*]+)\*\*)|(__([^_]+)__)|(\*([^*]+)\*)|(_([^_]+)_)|(`([^`]+)`)|(\[([^\]]+)\]\(([^)]+)\))/g;

const renderInline = (
	text: string,
	color: string,
	mutedColor: string,
	keyPrefix: string,
): ReactNode[] => {
	const nodes: ReactNode[] = [];
	let lastIndex = 0;
	let match: RegExpExecArray | null;
	INLINE_RE.lastIndex = 0;
	let i = 0;
	// biome-ignore lint/suspicious/noAssignInExpressions: standard regex exec loop
	while ((match = INLINE_RE.exec(text)) !== null) {
		if (match.index > lastIndex) {
			nodes.push(text.slice(lastIndex, match.index));
		}
		const key = `${keyPrefix}-${i++}`;
		if (match[2] !== undefined || match[4] !== undefined) {
			nodes.push(
				<Text key={key} className="font-body-bold">
					{match[2] ?? match[4]}
				</Text>,
			);
		} else if (match[6] !== undefined || match[8] !== undefined) {
			nodes.push(
				<Text key={key} style={{ fontStyle: "italic" }}>
					{match[6] ?? match[8]}
				</Text>,
			);
		} else if (match[10] !== undefined) {
			nodes.push(
				<Text key={key} className="font-mono" style={{ color: mutedColor }}>
					{match[10]}
				</Text>,
			);
		} else if (match[12] !== undefined && match[13] !== undefined) {
			const url = match[13];
			nodes.push(
				<Text
					key={key}
					className="font-body-medium"
					style={{ color, textDecorationLine: "underline" }}
					onPress={() => {
						void Linking.openURL(url).catch(() => {});
					}}
				>
					{match[12]}
				</Text>,
			);
		}
		lastIndex = match.index + match[0].length;
	}
	if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
	return nodes;
};

const LIST_LINE_RE = /^\s*(?:[-*]|(\d+)\.)\s+(.*)$/;
const isListBlock = (lines: string[]): boolean =>
	lines.some((line) => LIST_LINE_RE.test(line)) &&
	lines.every((line) => line.trim() === "" || LIST_LINE_RE.test(line));

export const AskMarkdownMessage = ({
	markdown,
	tone,
}: AskMarkdownMessageProps) => {
	const color =
		tone === "user" ? solenneColors.surface : solenneColors.espresso;
	const mutedColor =
		tone === "user" ? solenneColors.surface : solenneColors.espresso75;
	const blocks = markdown.trim().split(/\n{2,}/);

	return (
		<View>
			{blocks.map((block, blockIndex) => {
				const lines = block.split("\n");
				const marginTop = blockIndex === 0 ? 0 : 8;

				if (isListBlock(lines)) {
					const items = lines.filter((line) => line.trim() !== "");
					return (
						<View
							// biome-ignore lint/suspicious/noArrayIndexKey: blocks are a stable snapshot
							key={blockIndex}
							style={{ marginTop, gap: 4 }}
						>
							{items.map((line, itemIndex) => {
								const parsed = line.match(LIST_LINE_RE);
								const bullet = parsed?.[1] ? `${parsed[1]}.` : "•";
								const content = parsed?.[2] ?? line;
								return (
									<View
										// biome-ignore lint/suspicious/noArrayIndexKey: list items are stable
										key={itemIndex}
										style={{ flexDirection: "row", gap: 8 }}
									>
										<Text
											className="font-body text-[15px] leading-[21px]"
											style={{ color: mutedColor }}
										>
											{bullet}
										</Text>
										<Text
											className="font-body text-[15px] leading-[21px] flex-1"
											style={{ color }}
										>
											{renderInline(
												content,
												color,
												mutedColor,
												`b${blockIndex}-i${itemIndex}`,
											)}
										</Text>
									</View>
								);
							})}
						</View>
					);
				}

				return (
					<Text
						// biome-ignore lint/suspicious/noArrayIndexKey: blocks are a stable snapshot
						key={blockIndex}
						className="font-body text-[15px] leading-[21px]"
						style={{ color, marginTop }}
					>
						{renderInline(block, color, mutedColor, `b${blockIndex}`)}
					</Text>
				);
			})}
		</View>
	);
};
