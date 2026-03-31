import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
	id: string;
	label: string;
	type: "email" | "password" | "text";
	value: string;
	onChange: (value: string) => void;
};

export const AuthField = ({ id, label, type, value, onChange }: Props) => (
	<div className="flex flex-col gap-1">
		<Label htmlFor={id}>{label}</Label>
		<Input
			id={id}
			type={type}
			value={value}
			onChange={(e) => onChange(e.target.value)}
			required
		/>
	</div>
);
