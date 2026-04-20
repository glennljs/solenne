import * as React from "react";
import { AlertDialog as AlertDialogPrimitive } from "radix-ui";
import { cx } from "../cx";

type AlertDialogButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type AlertDialogButtonSize = "sm" | "md" | "lg";

export function AlertDialog(
	props: React.ComponentProps<typeof AlertDialogPrimitive.Root>,
) {
	return <AlertDialogPrimitive.Root {...props} />;
}

export function AlertDialogTrigger(
	props: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>,
) {
	return <AlertDialogPrimitive.Trigger {...props} />;
}

export function AlertDialogPortal(
	props: React.ComponentProps<typeof AlertDialogPrimitive.Portal>,
) {
	return <AlertDialogPrimitive.Portal {...props} />;
}

export const AlertDialogOverlay = React.forwardRef<
	React.ElementRef<typeof AlertDialogPrimitive.Overlay>,
	React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Overlay>
>(function AlertDialogOverlay({ className, ...props }, ref) {
	return (
		<AlertDialogPrimitive.Overlay
			{...props}
			ref={ref}
			className={cx("su-alert-dialog-overlay", className)}
		/>
	);
});

export const AlertDialogContent = React.forwardRef<
	React.ElementRef<typeof AlertDialogPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Content>
>(function AlertDialogContent({ className, ...props }, ref) {
	return (
		<AlertDialogPortal>
			<AlertDialogOverlay />
			<AlertDialogPrimitive.Content
				{...props}
				ref={ref}
				className={cx("su-alert-dialog-content", className)}
			/>
		</AlertDialogPortal>
	);
});

export function AlertDialogHeader({
	className,
	...props
}: React.ComponentProps<"div">) {
	return <div {...props} className={cx("su-alert-dialog-header", className)} />;
}

export function AlertDialogFooter({
	className,
	...props
}: React.ComponentProps<"div">) {
	return <div {...props} className={cx("su-alert-dialog-footer", className)} />;
}

export const AlertDialogTitle = React.forwardRef<
	React.ElementRef<typeof AlertDialogPrimitive.Title>,
	React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Title>
>(function AlertDialogTitle({ className, ...props }, ref) {
	return (
		<AlertDialogPrimitive.Title
			{...props}
			ref={ref}
			className={cx("su-alert-dialog-title", className)}
		/>
	);
});

export const AlertDialogDescription = React.forwardRef<
	React.ElementRef<typeof AlertDialogPrimitive.Description>,
	React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Description>
>(function AlertDialogDescription({ className, ...props }, ref) {
	return (
		<AlertDialogPrimitive.Description
			{...props}
			ref={ref}
			className={cx("su-alert-dialog-description", className)}
		/>
	);
});

type AlertDialogActionProps = React.ComponentPropsWithoutRef<
	typeof AlertDialogPrimitive.Action
> & {
	variant?: AlertDialogButtonVariant;
	size?: AlertDialogButtonSize;
};

export const AlertDialogAction = React.forwardRef<
	React.ElementRef<typeof AlertDialogPrimitive.Action>,
	AlertDialogActionProps
>(function AlertDialogAction(
	{ className, size = "md", variant = "primary", ...props },
	ref,
) {
	return (
		<AlertDialogPrimitive.Action
			{...props}
			ref={ref}
			className={cx("su-button", className)}
			data-size={size}
			data-variant={variant}
		/>
	);
});

export const AlertDialogCancel = React.forwardRef<
	React.ElementRef<typeof AlertDialogPrimitive.Cancel>,
	AlertDialogActionProps
>(function AlertDialogCancel(
	{ className, size = "md", variant = "outline", ...props },
	ref,
) {
	return (
		<AlertDialogPrimitive.Cancel
			{...props}
			ref={ref}
			className={cx("su-button", className)}
			data-size={size}
			data-variant={variant}
		/>
	);
});
