import type { CSSProperties } from "react";

/**
 * Stagger delay for `.reveal` elements. The scoped CSS reads `--d` as the
 * transition-delay, so a value of `120` becomes `transition-delay: 120ms`.
 */
export function revealDelay(ms: number): CSSProperties {
	return { "--d": `${ms}ms` } as unknown as CSSProperties;
}
