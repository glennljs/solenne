import * as React from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import { cx } from "../cx";

export function Select(props: React.ComponentProps<typeof SelectPrimitive.Root>) {
	return <SelectPrimitive.Root {...props} />;
}

export function SelectGroup(
	props: React.ComponentProps<typeof SelectPrimitive.Group>,
) {
	return <SelectPrimitive.Group {...props} />;
}

export function SelectValue(
	props: React.ComponentProps<typeof SelectPrimitive.Value>,
) {
	return <SelectPrimitive.Value {...props} />;
}

export const SelectTrigger = React.forwardRef<
	React.ElementRef<typeof SelectPrimitive.Trigger>,
	React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(function SelectTrigger({ children, className, ...props }, ref) {
	return (
		<SelectPrimitive.Trigger
			{...props}
			ref={ref}
			className={cx("su-select-trigger", className)}
		>
			{children}
			<SelectPrimitive.Icon asChild>
				<ChevronDown className="h-4 w-4" />
			</SelectPrimitive.Icon>
		</SelectPrimitive.Trigger>
	);
});

export const SelectContent = React.forwardRef<
	React.ElementRef<typeof SelectPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(function SelectContent(
	{ children, className, position = "popper", ...props },
	ref,
) {
	return (
		<SelectPrimitive.Portal>
			<SelectPrimitive.Content
				{...props}
				ref={ref}
				position={position}
				className={cx("su-select-content", className)}
			>
				<SelectScrollUpButton />
				<SelectPrimitive.Viewport className="su-select-viewport">
					{children}
				</SelectPrimitive.Viewport>
				<SelectScrollDownButton />
			</SelectPrimitive.Content>
		</SelectPrimitive.Portal>
	);
});

export const SelectLabel = React.forwardRef<
	React.ElementRef<typeof SelectPrimitive.Label>,
	React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(function SelectLabel({ className, ...props }, ref) {
	return (
		<SelectPrimitive.Label
			{...props}
			ref={ref}
			className={cx("su-select-label", className)}
		/>
	);
});

export const SelectItem = React.forwardRef<
	React.ElementRef<typeof SelectPrimitive.Item>,
	React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(function SelectItem({ children, className, ...props }, ref) {
	return (
		<SelectPrimitive.Item
			{...props}
			ref={ref}
			className={cx("su-select-item", className)}
		>
			<span className="su-select-item-indicator">
				<SelectPrimitive.ItemIndicator>
					<Check className="h-4 w-4" />
				</SelectPrimitive.ItemIndicator>
			</span>
			<SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
		</SelectPrimitive.Item>
	);
});

export const SelectSeparator = React.forwardRef<
	React.ElementRef<typeof SelectPrimitive.Separator>,
	React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(function SelectSeparator({ className, ...props }, ref) {
	return (
		<SelectPrimitive.Separator
			{...props}
			ref={ref}
			className={cx("su-select-separator", className)}
		/>
	);
});

export const SelectScrollUpButton = React.forwardRef<
	React.ElementRef<typeof SelectPrimitive.ScrollUpButton>,
	React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>
>(function SelectScrollUpButton({ className, ...props }, ref) {
	return (
		<SelectPrimitive.ScrollUpButton
			{...props}
			ref={ref}
			className={cx("su-select-scroll-button", className)}
		>
			<ChevronUp className="h-4 w-4" />
		</SelectPrimitive.ScrollUpButton>
	);
});

export const SelectScrollDownButton = React.forwardRef<
	React.ElementRef<typeof SelectPrimitive.ScrollDownButton>,
	React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>
>(function SelectScrollDownButton({ className, ...props }, ref) {
	return (
		<SelectPrimitive.ScrollDownButton
			{...props}
			ref={ref}
			className={cx("su-select-scroll-button", className)}
		>
			<ChevronDown className="h-4 w-4" />
		</SelectPrimitive.ScrollDownButton>
	);
});
