import type { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import type { ConvexReactClient } from "convex/react";
import { routeTree } from "./routeTree.gen";

export type RouterContext = {
	convex: ConvexReactClient;
	queryClient: QueryClient;
};

export const router = createRouter({
	routeTree,
	context: { convex: undefined!, queryClient: undefined! },
});

declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}
