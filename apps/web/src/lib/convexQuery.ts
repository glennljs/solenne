import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import type {
	FunctionArgs,
	FunctionReference,
	FunctionReturnType,
} from "convex/server";

type EmptyObject = Record<string, never>;
type ConvexQueryArgsOrSkip<FuncRef extends FunctionReference<"query">> =
	keyof FunctionArgs<FuncRef> extends never
		? [args?: EmptyObject | "skip"]
		: EmptyObject extends FunctionArgs<FuncRef>
			? [args?: FunctionArgs<FuncRef> | "skip"]
			: [args: FunctionArgs<FuncRef> | "skip"];

export { convexQuery };

export const useConvexQuery = <Query extends FunctionReference<"query">>(
	query: Query,
	...args: ConvexQueryArgsOrSkip<Query>
): FunctionReturnType<Query> | undefined => {
	const { data } = useQuery({
		...convexQuery(query, ...args),
	});

	return data;
};
