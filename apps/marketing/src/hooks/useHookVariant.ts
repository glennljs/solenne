export type HookVariant = {
	id: string;
	headline: string;
	subline: string;
	ctaHeadline: string;
};

const HOOKS: Record<string, HookVariant> = {
	deadline: {
		id: "deadline",
		headline: "Forgot a permission slip again?",
		subline: "We turn school emails into tasks automatically.",
		ctaHeadline: "Never miss a permission slip again.",
	},
	overload: {
		id: "overload",
		headline: "Keeping track of school stuff is way too hard.",
		subline: "Emails, forms, deadlines — organized automatically.",
		ctaHeadline: "Get school stuff organized. Automatically.",
	},
	coparent: {
		id: "coparent",
		headline: "\u201CI thought you handled it.\u201D",
		subline:
			"Shared task list from school messages. No more missed handoffs.",
		ctaHeadline: "No more missed handoffs.",
	},
};

const DEFAULT_HOOK = "deadline";

export function useHookVariant(): HookVariant {
	const params = new URLSearchParams(window.location.search);
	const key = params.get("h") ?? DEFAULT_HOOK;
	return HOOKS[key] ?? HOOKS[DEFAULT_HOOK];
}
