import { createRouter } from "@tanstack/react-router";
import type { ConvexReactClient } from "convex/react";
import { routeTree } from "./routeTree.gen";

export type RouterContext = {
	convex: ConvexReactClient;
};

export const router = createRouter({
	routeTree,
	context: { convex: undefined! },
});

declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}
