import {
	createContext,
	type ReactNode,
	useContext,
	useMemo,
	useState,
} from "react";

type MobileNavValue = {
	open: boolean;
	setOpen: (open: boolean) => void;
};

const MobileNavContext = createContext<MobileNavValue | null>(null);

type MobileNavProviderProps = {
	children: ReactNode;
};

export function MobileNavProvider({ children }: MobileNavProviderProps) {
	const [open, setOpen] = useState(false);
	const value = useMemo<MobileNavValue>(() => ({ open, setOpen }), [open]);
	return (
		<MobileNavContext.Provider value={value}>
			{children}
		</MobileNavContext.Provider>
	);
}

export function useMobileNav(): MobileNavValue {
	const ctx = useContext(MobileNavContext);
	if (!ctx) {
		throw new Error("useMobileNav must be used inside MobileNavProvider");
	}
	return ctx;
}
