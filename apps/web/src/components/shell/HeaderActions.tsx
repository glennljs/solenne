import {
	createContext,
	type ReactNode,
	useContext,
	useState,
} from "react";
import { createPortal } from "react-dom";

type HeaderActionsContextValue = {
	slotEl: HTMLElement | null;
	setSlotEl: (el: HTMLElement | null) => void;
};

const HeaderActionsContext = createContext<HeaderActionsContextValue | null>(
	null,
);

export function HeaderActionsProvider({ children }: { children: ReactNode }) {
	const [slotEl, setSlotEl] = useState<HTMLElement | null>(null);
	return (
		<HeaderActionsContext.Provider value={{ slotEl, setSlotEl }}>
			{children}
		</HeaderActionsContext.Provider>
	);
}

export function HeaderActionsSlot({ className }: { className?: string }) {
	const ctx = useContext(HeaderActionsContext);
	if (!ctx) {
		throw new Error(
			"HeaderActionsSlot must be used within HeaderActionsProvider",
		);
	}
	return <div ref={ctx.setSlotEl} className={className} />;
}

export function HeaderActions({ children }: { children: ReactNode }) {
	const ctx = useContext(HeaderActionsContext);
	if (!ctx) {
		throw new Error(
			"HeaderActions must be used within HeaderActionsProvider",
		);
	}
	if (!ctx.slotEl) return null;
	return createPortal(children, ctx.slotEl);
}
