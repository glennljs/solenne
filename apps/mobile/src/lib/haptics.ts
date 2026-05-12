import * as Haptics from "expo-haptics";

const runHaptic = (feedback: Promise<void>) => {
	feedback.catch(() => {});
};

export const hapticSelection = () => {
	runHaptic(Haptics.selectionAsync());
};

export const hapticSuccess = () => {
	runHaptic(
		Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
	);
};

export const hapticWarning = () => {
	runHaptic(
		Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
	);
};
