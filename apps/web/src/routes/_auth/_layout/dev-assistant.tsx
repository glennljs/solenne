import { createFileRoute } from "@tanstack/react-router";
import { DevAssistantPage } from "@/components/dev/DevAssistantPage";

// Hidden dev-only harness for manually exercising the natural-language backend
// (PRD A quick-create + PRD C assistant). Reachable at /dev-assistant; not
// linked in the sidebar nav. Safe to delete with the components/dev/ folder.
export const Route = createFileRoute("/_auth/_layout/dev-assistant")({
	component: DevAssistantPage,
});
