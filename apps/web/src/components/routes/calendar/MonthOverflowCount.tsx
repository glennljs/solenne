type MonthOverflowCountProps = {
	count: number;
	onClick: () => void;
};

export const MonthOverflowCount = ({
	count,
	onClick,
}: MonthOverflowCountProps) => (
	<button
		type="button"
		onClick={onClick}
		className="cursor-pointer border-none bg-transparent pl-1 text-left text-[10px] text-espresso-50 hover:text-espresso hover:underline"
	>
		+{count} more
	</button>
);
