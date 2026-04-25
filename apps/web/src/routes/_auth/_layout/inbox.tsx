import { createFileRoute } from "@tanstack/react-router";
import { OperationalInboxPage } from "../../../components/routes/inbox/OperationalInboxPage";
import { prefetchInboxQueries } from "../../../lib/inboxPrefetch";

export const Route = createFileRoute("/_auth/_layout/inbox")({
	loader: ({ context: { queryClient } }) => prefetchInboxQueries(queryClient),
	component: InboxPage,
});

function InboxPage() {
	return <OperationalInboxPage />;
}
