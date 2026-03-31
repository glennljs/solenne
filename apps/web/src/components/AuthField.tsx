type Props = {
	id: string;
	label: string;
	type: "email" | "password" | "text";
	value: string;
	onChange: (value: string) => void;
};

export const AuthField = ({ id, label, type, value, onChange }: Props) => (
	<div className="flex flex-col gap-1">
		<label htmlFor={id} className="text-sm font-medium text-gray-700">
			{label}
		</label>
		<input
			id={id}
			type={type}
			value={value}
			onChange={(e) => onChange(e.target.value)}
			required
			className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900"
		/>
	</div>
);
