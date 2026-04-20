import { createFileRoute } from "@tanstack/react-router";
import { OperationalInboxPage } from "../../../components/routes/inbox/OperationalInboxPage";

export const Route = createFileRoute("/_auth/_layout/inbox")({
	component: InboxPage,
});

function InboxPage() {
	return <OperationalInboxPage />;
}
