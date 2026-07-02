import { useSyncExternalStore } from "react";

export type UndoToast = {
	id: number;
	message: string;
	onUndo: () => Promise<void>;
};

const UNDO_TOAST_DURATION_MS = 5000;

// Module-level store (not React state) so a toast fired right before a
// navigation (e.g. dismissing from the task modal) survives the unmount of
// the screen that triggered it.
let currentToast: UndoToast | null = null;
let dismissTimer: ReturnType<typeof setTimeout> | null = null;
let nextToastId = 1;
const listeners = new Set<() => void>();

const emit = () => {
	for (const listener of listeners) listener();
};

export const showUndoToast = (args: {
	message: string;
	onUndo: () => Promise<void>;
}) => {
	if (dismissTimer !== null) clearTimeout(dismissTimer);
	currentToast = {
		id: nextToastId++,
		message: args.message,
		onUndo: args.onUndo,
	};
	dismissTimer = setTimeout(dismissUndoToast, UNDO_TOAST_DURATION_MS);
	emit();
};

export const dismissUndoToast = () => {
	if (dismissTimer !== null) {
		clearTimeout(dismissTimer);
		dismissTimer = null;
	}
	if (currentToast === null) return;
	currentToast = null;
	emit();
};

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

const getSnapshot = () => currentToast;

export const useUndoToastState = () =>
	useSyncExternalStore(subscribe, getSnapshot);
