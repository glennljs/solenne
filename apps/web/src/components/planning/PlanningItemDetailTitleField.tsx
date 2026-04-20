import { useLayoutEffect, useRef } from "react";

interface PlanningItemDetailTitleFieldProps {
	value: string;
	onChange: (value: string) => void;
}

export const PlanningItemDetailTitleField = ({
	value,
	onChange,
}: PlanningItemDetailTitleFieldProps) => {
	const ref = useRef<HTMLTextAreaElement | null>(null);

	useLayoutEffect(() => {
		const node = ref.current;
		if (!node) return;
		node.style.height = "auto";
		node.style.height = `${node.scrollHeight}px`;
	});

	return (
		<textarea
			ref={ref}
			id="planning-item-title"
			value={value}
			onChange={(event) => onChange(event.target.value.replace(/\n/g, ""))}
			onKeyDown={(event) => {
				if (event.key === "Enter") event.preventDefault();
			}}
			placeholder="Untitled"
			rows={1}
			className="block w-full resize-none overflow-hidden border-0 border-b border-transparent bg-transparent px-0 pb-1 font-display text-2xl font-medium leading-tight tracking-tight text-espresso placeholder:text-stone focus:border-sage/40 focus:outline-none"
		/>
	);
};
