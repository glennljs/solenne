import { useConvexAuth, useMutation } from "convex/react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { View } from "react-native";

import { api } from "@/convex/api";
import { FullScreenStatus } from "@/navigation/FullScreenStatus";

export default function AcceptInviteRoute() {
	const { token } = useLocalSearchParams<{ token?: string }>();
	const router = useRouter();
	const prepareInviteRedirect = useMutation(api.invites.prepareInviteRedirect);
	const { isLoading, isAuthenticated } = useConvexAuth();
	const hasStartedRef = useRef(false);

	useEffect(() => {
		if (isLoading || hasStartedRef.current) return;
		hasStartedRef.current = true;

		const run = async () => {
			if (!token) {
				router.replace(
					isAuthenticated
						? { pathname: "/onboarding", params: { inviteStatus: "missing" } }
						: {
								pathname: "/sign-up",
								params: { postAuth: "onboarding", inviteStatus: "missing" },
							},
				);
				return;
			}

			try {
				const result = await prepareInviteRedirect({ token });
				if (result.status === "pending" && result.inviteHandoffId) {
					router.replace(
						isAuthenticated
							? {
									pathname: "/onboarding",
									params: { invite: result.inviteHandoffId },
								}
							: {
									pathname: "/sign-up",
									params: {
										postAuth: "onboarding",
										invite: result.inviteHandoffId,
									},
								},
					);
					return;
				}

				router.replace(
					isAuthenticated
						? {
								pathname: "/onboarding",
								params: { inviteStatus: result.status },
							}
						: {
								pathname: "/sign-up",
								params: { postAuth: "onboarding", inviteStatus: result.status },
							},
				);
			} catch {
				router.replace(
					isAuthenticated
						? { pathname: "/onboarding", params: { inviteStatus: "missing" } }
						: {
								pathname: "/sign-up",
								params: { postAuth: "onboarding", inviteStatus: "missing" },
							},
				);
			}
		};

		void run();
	}, [isAuthenticated, isLoading, prepareInviteRedirect, router, token]);

	return (
		<View className="flex-1 bg-cream">
			<FullScreenStatus
				title="Checking invite"
				body="Looking up your invite…"
			/>
		</View>
	);
}
