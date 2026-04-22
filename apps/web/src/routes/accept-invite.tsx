import { api } from "@convex/_generated/api";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useConvexAuth, useMutation } from "convex/react";
import { useEffect, useRef } from "react";
import { LoadingScreen } from "../components/LoadingScreen";
import { trackEvent } from "../lib/analytics";
import { log } from "../lib/logger";

export const Route = createFileRoute("/accept-invite")({
	validateSearch: (search) => ({
		token: typeof search.token === "string" ? search.token : undefined,
	}),
	component: AcceptInvitePage,
});

function AcceptInvitePage() {
	const { token } = Route.useSearch();
	const navigate = useNavigate();
	const prepareInviteRedirect = useMutation(api.invites.prepareInviteRedirect);
	const { isLoading, isAuthenticated } = useConvexAuth();
	const hasStartedRef = useRef(false);

	useEffect(() => {
		if (isLoading || hasStartedRef.current) return;
		hasStartedRef.current = true;

		const run = async () => {
			if (!token) {
				trackEvent("invite_redirect_processed", {
					outcome: "missing",
					authenticated: isAuthenticated,
				});
				await navigate({
					to: isAuthenticated ? "/onboarding" : "/sign-up",
					search: isAuthenticated
						? { step: undefined, invite: undefined, inviteStatus: "missing" }
						: {
								postAuth: "onboarding",
								invite: undefined,
								inviteStatus: "missing",
							},
					replace: true,
				});
				return;
			}

			try {
				const result = await prepareInviteRedirect({ token });
				if (result.status === "pending" && result.inviteHandoffId) {
					trackEvent("invite_redirect_processed", {
						outcome: "pending",
						authenticated: isAuthenticated,
					});
					await navigate({
						to: isAuthenticated ? "/onboarding" : "/sign-up",
						search: isAuthenticated
							? {
									step: undefined,
									invite: result.inviteHandoffId,
									inviteStatus: undefined,
								}
							: {
									postAuth: "onboarding",
									invite: result.inviteHandoffId,
									inviteStatus: undefined,
								},
						replace: true,
					});
					return;
				}

				trackEvent("invite_redirect_processed", {
					outcome: result.status,
					authenticated: isAuthenticated,
				});
				await navigate({
					to: isAuthenticated ? "/onboarding" : "/sign-up",
					search: isAuthenticated
						? {
								step: undefined,
								invite: undefined,
								inviteStatus: result.status,
							}
						: {
								postAuth: "onboarding",
								invite: undefined,
								inviteStatus: result.status,
							},
					replace: true,
				});
			} catch (error) {
				trackEvent("invite_redirect_processed", {
					outcome: "error",
					authenticated: isAuthenticated,
				});
				log.error("Prepare invite redirect failed", {
					error: error instanceof Error ? error.message : String(error),
				});
				await navigate({
					to: isAuthenticated ? "/onboarding" : "/sign-up",
					search: isAuthenticated
						? { step: undefined, invite: undefined, inviteStatus: "missing" }
						: {
								postAuth: "onboarding",
								invite: undefined,
								inviteStatus: "missing",
							},
					replace: true,
				});
			}
		};

		void run();
	}, [isAuthenticated, isLoading, navigate, prepareInviteRedirect, token]);

	return <LoadingScreen />;
}
