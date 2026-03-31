type DashboardHeaderProps = {
	name: string;
	onSignOut: () => void;
};

export const DashboardHeader = ({ name, onSignOut }: DashboardHeaderProps) => (
	<header className="flex items-center justify-between mb-8">
		<h1 className="text-2xl font-semibold">{name}</h1>
		<button
			type="button"
			onClick={onSignOut}
			className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-sm"
		>
			Sign out
		</button>
	</header>
);
