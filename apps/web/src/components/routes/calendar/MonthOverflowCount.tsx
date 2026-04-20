type MonthOverflowCountProps = {
	count: number;
};

export const MonthOverflowCount = ({ count }: MonthOverflowCountProps) => (
	<span className="pl-1 text-[10px] text-espresso-50">+{count} more</span>
);
