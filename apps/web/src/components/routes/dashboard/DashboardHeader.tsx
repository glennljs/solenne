import { Button } from "@/components/ui/button";

type DashboardHeaderProps = {
	name: string;
	onSignOut: () => void;
};

export const DashboardHeader = ({ name, onSignOut }: DashboardHeaderProps) => (
	<header className="flex items-center justify-between mb-8">
		<h1 className="text-2xl font-semibold">{name}</h1>
		<Button variant="outline" size="sm" onClick={onSignOut}>
			Sign out
		</Button>
	</header>
);
