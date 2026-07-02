import { Input } from "@solenne/ui";
import { Search, X } from "lucide-react";

type InboxSearchInputProps = {
	value: string;
	onChange: (value: string) => void;
};

export const InboxSearchInput = ({
	value,
	onChange,
}: InboxSearchInputProps) => (
	<div className="relative w-full sm:w-64">
		<Search className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 h-4 w-4 text-espresso-50" />
		<Input
			type="text"
			value={value}
			onChange={(event) => onChange(event.target.value)}
			placeholder="Search items"
			aria-label="Search items"
			// .su-input sets a shorthand `padding`, which beats Tailwind padding
			// utilities, so the icon/clear gutters need inline padding.
			style={{ paddingLeft: "2.25rem", paddingRight: "2.25rem" }}
		/>
		{value ? (
			<button
				type="button"
				aria-label="Clear search"
				onClick={() => onChange("")}
				className="-translate-y-1/2 absolute top-1/2 right-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border-none bg-transparent text-espresso-50 transition-colors hover:bg-oat-light hover:text-espresso"
			>
				<X className="h-3.5 w-3.5" />
			</button>
		) : null}
	</div>
);
