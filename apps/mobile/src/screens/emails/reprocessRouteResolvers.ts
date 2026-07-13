// The reprocess guidance form is a route (fullScreenModal, like /task), so the
// email detail screen can't hand a callback through navigation params. The
// caller registers its resolver here, passes the returned id in params, and
// the /reprocess-email screen consumes it on submit — all within the same JS
// runtime, so it survives the native modal stack.
type ReprocessResolver = (guidance: string) => void;

const resolvers = new Map<string, ReprocessResolver>();
let counter = 0;

export const registerReprocessResolver = (
	resolver: ReprocessResolver,
): string => {
	counter += 1;
	const id = `reprocess_${Date.now()}_${counter}`;
	resolvers.set(id, resolver);
	return id;
};

// Returns the resolver and removes it (one-shot). Null if it was already
// consumed or never registered.
export const consumeReprocessResolver = (
	id: string | undefined,
): ReprocessResolver | null => {
	if (!id) return null;
	const resolver = resolvers.get(id) ?? null;
	resolvers.delete(id);
	return resolver;
};

// Drop a registered resolver without calling it (e.g. the user backs out of
// the form without submitting).
export const discardReprocessResolver = (id: string | undefined): void => {
	if (id) resolvers.delete(id);
};
