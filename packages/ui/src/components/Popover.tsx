import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { cx } from "../cx";

export function Popover(
	props: React.ComponentProps<typeof PopoverPrimitive.Root>,
) {
	return <PopoverPrimitive.Root {...props} />;
}

export function PopoverTrigger(
	props: React.ComponentProps<typeof PopoverPrimitive.Trigger>,
) {
	return <PopoverPrimitive.Trigger {...props} />;
}

export function PopoverAnchor(
	props: React.ComponentProps<typeof PopoverPrimitive.Anchor>,
) {
	return <PopoverPrimitive.Anchor {...props} />;
}

export const PopoverContent = React.forwardRef<
	React.ElementRef<typeof PopoverPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(function PopoverContent(
	{ className, align = "start", sideOffset = 8, ...props },
	ref,
) {
	return (
		<PopoverPrimitive.Portal>
			<PopoverPrimitive.Content
				{...props}
				ref={ref}
				align={align}
				sideOffset={sideOffset}
				className={cx("su-popover-content", className)}
			/>
		</PopoverPrimitive.Portal>
	);
});
