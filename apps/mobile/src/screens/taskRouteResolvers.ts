import type { QuickCreateDraftValue } from "./CreateTaskSheetSession";

// The task editor is a route now, so the Ask proposal-edit flow can't hand a
// callback through navigation params. Instead the caller registers its resolver
// here, passes the returned id in params, and the /task screen consumes it on
// save — all within the same JS runtime, so it survives the native modal stack.
type DraftEditResolver = (edited: QuickCreateDraftValue) => void;

const resolvers = new Map<string, DraftEditResolver>();
let counter = 0;

export const registerTaskResolver = (resolver: DraftEditResolver): string => {
	counter += 1;
	const id = `resolver_${Date.now()}_${counter}`;
	resolvers.set(id, resolver);
	return id;
};

// Returns the resolver and removes it (one-shot). Null if it was already
// consumed or never registered.
export const consumeTaskResolver = (
	id: string | undefined,
): DraftEditResolver | null => {
	if (!id) return null;
	const resolver = resolvers.get(id) ?? null;
	resolvers.delete(id);
	return resolver;
};

// Drop a registered resolver without calling it (e.g. the screen unmounts after
// the user backs out without saving).
export const discardTaskResolver = (id: string | undefined): void => {
	if (id) resolvers.delete(id);
};
