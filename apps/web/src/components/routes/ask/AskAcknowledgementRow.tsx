export const AskAcknowledgementRow = ({ message }: { message: string }) => (
	<div className="flex justify-start">
		<div className="max-w-[85%] rounded-2xl bg-oat-light px-3.5 py-2 text-sm text-espresso">
			{message}
		</div>
	</div>
);
