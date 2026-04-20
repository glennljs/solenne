import * as React from "react";
import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cx } from "../cx";

export function Sheet(
	props: React.ComponentProps<typeof DialogPrimitive.Root>,
) {
	return <DialogPrimitive.Root {...props} />;
}

export function SheetTrigger(
	props: React.ComponentProps<typeof DialogPrimitive.Trigger>,
) {
	return <DialogPrimitive.Trigger {...props} />;
}

export function SheetPortal(
	props: React.ComponentProps<typeof DialogPrimitive.Portal>,
) {
	return <DialogPrimitive.Portal {...props} />;
}

export const SheetOverlay = React.forwardRef<
	React.ElementRef<typeof DialogPrimitive.Overlay>,
	React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(function SheetOverlay({ className, ...props }, ref) {
	return (
		<DialogPrimitive.Overlay
			{...props}
			ref={ref}
			className={cx("su-sheet-overlay", className)}
		/>
	);
});

export const SheetContent = React.forwardRef<
	React.ElementRef<typeof DialogPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(function SheetContent({ className, children, ...props }, ref) {
	return (
		<SheetPortal>
			<SheetOverlay />
			<DialogPrimitive.Content
				{...props}
				ref={ref}
				className={cx("su-sheet-content", className)}
			>
				{children}
			</DialogPrimitive.Content>
		</SheetPortal>
	);
});

export const SheetClose = React.forwardRef<
	React.ElementRef<typeof DialogPrimitive.Close>,
	React.ComponentPropsWithoutRef<typeof DialogPrimitive.Close> & {
		withIcon?: boolean;
	}
>(function SheetClose(
	{ children, className, withIcon = false, ...props },
	ref,
) {
	return (
		<DialogPrimitive.Close
			{...props}
			ref={ref}
			className={cx("su-sheet-close", className)}
		>
			{children ?? (withIcon ? <X aria-hidden="true" className="h-4 w-4" /> : null)}
			<span className="sr-only">Close</span>
		</DialogPrimitive.Close>
	);
});

export function SheetHeader({
	className,
	...props
}: React.ComponentProps<"div">) {
	return <div {...props} className={cx("su-sheet-header", className)} />;
}

export function SheetBody({
	className,
	...props
}: React.ComponentProps<"div">) {
	return <div {...props} className={cx("su-sheet-body", className)} />;
}

export function SheetFooter({
	className,
	...props
}: React.ComponentProps<"div">) {
	return <div {...props} className={cx("su-sheet-footer", className)} />;
}

export const SheetTitle = React.forwardRef<
	React.ElementRef<typeof DialogPrimitive.Title>,
	React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(function SheetTitle({ className, ...props }, ref) {
	return (
		<DialogPrimitive.Title
			{...props}
			ref={ref}
			className={cx("su-sheet-title", className)}
		/>
	);
});

export const SheetDescription = React.forwardRef<
	React.ElementRef<typeof DialogPrimitive.Description>,
	React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(function SheetDescription({ className, ...props }, ref) {
	return (
		<DialogPrimitive.Description
			{...props}
			ref={ref}
			className={cx("su-sheet-description", className)}
		/>
	);
});
