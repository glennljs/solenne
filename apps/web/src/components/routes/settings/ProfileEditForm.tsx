import { Button, Input, Label } from "@solenne/ui";
import { settingsInputClass, settingsSmallButtonClass } from "./settingsStyles";

type ProfileEditFormProps = {
	draft: {
		name: string;
	};
	saving: boolean;
	onDraftChange: (draft: { name: string }) => void;
	onSave: () => void | Promise<void>;
	onCancel: () => void;
};

export const ProfileEditForm = ({
	draft,
	saving,
	onDraftChange,
	onSave,
	onCancel,
}: ProfileEditFormProps) => (
	<div className="space-y-3 px-5 py-4">
		<div className="grid gap-1">
			<Label htmlFor="settings-profile-name">Display name</Label>
			<Input
				id="settings-profile-name"
				value={draft.name}
				onChange={(event) =>
					onDraftChange({ ...draft, name: event.target.value })
				}
				className={settingsInputClass}
			/>
		</div>
		<div className="flex items-center justify-end gap-2">
			<Button
				onClick={onCancel}
				className={settingsSmallButtonClass}
				size="sm"
				variant="ghost"
			>
				Cancel
			</Button>
			<Button
				disabled={saving || draft.name.trim().length === 0}
				onClick={() => void onSave()}
				className={settingsSmallButtonClass}
				size="sm"
			>
				{saving ? "Saving" : "Save"}
			</Button>
		</div>
	</div>
);
