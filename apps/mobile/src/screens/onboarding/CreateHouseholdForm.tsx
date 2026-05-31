import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";

import { api } from "@/convex/api";
import { Button, Input } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { getDetectedDateFormatPreference } from "../settings/settingsData";

function getDetectedTimezone() {
	return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

const errorTint = mixColor(solenneColors.typeDeadline, 0.08);
const errorBorder = mixColor(solenneColors.typeDeadline, 0.2);

interface CreateHouseholdFormProps {
	// Name captured at sign-in (Google/Apple), threaded down from the already-
	// resolved onboarding query so we can prefill without a second query or a
	// post-mount effect that would flash an empty field. See OnboardingScreen.
	suggestedDisplayName?: string;
}

export const CreateHouseholdForm = ({
	suggestedDisplayName,
}: CreateHouseholdFormProps) => {
	const createHousehold = useMutation(api.households.createHousehold);
	const [displayName, setDisplayName] = useState(suggestedDisplayName ?? "");
	const [name, setName] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const hasEditedDisplayNameRef = useRef(false);

	useEffect(() => {
		// This is intentionally a narrow prop-to-state sync. The SSO name can arrive
		// after the form has mounted, but remounting the form with a key would also
		// clear household name, errors, and loading state. Only apply the suggested
		// name while the user has not started editing this field.
		if (!hasEditedDisplayNameRef.current && suggestedDisplayName) {
			setDisplayName(suggestedDisplayName);
		}
	}, [suggestedDisplayName]);

	const handleSubmit = async () => {
		if (loading) return;
		setError(null);
		setLoading(true);
		try {
			const householdId = await createHousehold({
				name,
				timezone: getDetectedTimezone(),
				dateFormatPreference: getDetectedDateFormatPreference(),
				displayName: displayName.trim() || undefined,
			});
			trackEvent("household_created", { householdId });
			// Navigation is handled by OnboardingScreen via query state change
		} catch (err) {
			setError(
				err instanceof Error ? err.message : "Failed to create household.",
			);
		} finally {
			setLoading(false);
		}
	};

	const canSubmit =
		displayName.trim().length > 0 && name.trim().length > 0 && !loading;

	return (
		<View className="gap-4">
			<View className="gap-2">
				<Text className="text-espresso-75 font-mono-medium text-[11px] uppercase tracking-wider">
					Your name
				</Text>
				<Input
					autoCapitalize="words"
					autoComplete="name"
					onChangeText={(value) => {
						hasEditedDisplayNameRef.current = true;
						setDisplayName(value);
					}}
					placeholder="Jane Smith"
					returnKeyType="next"
					value={displayName}
				/>
			</View>

			<View className="gap-2">
				<Text className="text-espresso-75 font-mono-medium text-[11px] uppercase tracking-wider">
					Household name
				</Text>
				<Input
					autoCapitalize="words"
					onChangeText={setName}
					placeholder="The Smith Family"
					returnKeyType="done"
					value={name}
					onSubmitEditing={() => {
						void handleSubmit();
					}}
				/>
			</View>

			{error ? (
				<View
					style={{ backgroundColor: errorTint, borderColor: errorBorder }}
					className="rounded-lg border px-4 py-3"
				>
					<Text
						className="font-body text-[14px] leading-[20px]"
						style={{ color: solenneColors.typeDeadline }}
					>
						{error}
					</Text>
				</View>
			) : null}

			<Button
				disabled={!canSubmit}
				isLoading={loading}
				onPress={() => {
					void handleSubmit();
				}}
				size="lg"
				trailingIcon={
					<Ionicons
						name="arrow-forward"
						size={18}
						color={solenneColors.surface}
					/>
				}
			>
				{loading ? "Creating…" : "Create household"}
			</Button>
		</View>
	);
};
