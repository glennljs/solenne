import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { EmailDetailPage } from "../../../components/routes/emails/EmailDetailPage";
import { convexQuery } from "../../../lib/convexQuery";

const searchSchema = z.object({
	highlight: z.string().optional(),
	from: z.enum(["inbox", "emails"]).optional(),
});

export const Route = createFileRoute("/_auth/_layout/emails/$messageId")({
	validateSearch: searchSchema,
	loader: async ({ context: { queryClient }, params: { messageId } }) => {
		try {
			await queryClient.prefetchQuery(
				convexQuery(api.ingestion.getMessageForReview, {
					messageId: messageId as Id<"messages">,
				}),
			);
		} catch {
			// Prefetching is best-effort. The email detail route will surface query errors.
		}
	},
	component: EmailDetailRoute,
});

function EmailDetailRoute() {
	const { messageId } = Route.useParams();
	const { highlight, from } = Route.useSearch();
	return (
		<EmailDetailPage
			messageId={messageId as Id<"messages">}
			highlight={highlight}
			from={from}
		/>
	);
}
