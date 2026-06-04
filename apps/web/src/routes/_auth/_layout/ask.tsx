import { createFileRoute } from "@tanstack/react-router";
import { AskPage } from "@/components/routes/ask/AskPage";
import { prefetchAskQueries } from "@/lib/askPrefetch";

// Conversational assistant ("Ask") — PRD §9.3. One private thread per user acting
// on their active household; reads answer inline, writes become confirmable
// proposals.
export const Route = createFileRoute("/_auth/_layout/ask")({
	loader: ({ context: { queryClient } }) => prefetchAskQueries(queryClient),
	component: AskPage,
});
