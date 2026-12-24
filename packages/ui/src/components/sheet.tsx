"use client";

import { XIcon } from "lucide-react";
import { Dialog as SheetPrimitive } from "radix-ui";
import * as React from "react";

import { useKeyboardHeight } from "../hooks/use-keyboard-height";
import { Button } from "./button";
import { SheetGrabber } from "./sheet-grabber";
import { cn } from "../lib/utils";

/* ============================================================================
 * TYPES
 * ========================================================================= */

type SheetSide = "top" | "right" | "bottom" | "left";

type SheetProps = React.ComponentProps<typeof SheetPrimitive.Root>;
type SheetTriggerProps = React.ComponentProps<typeof SheetPrimitive.Trigger>;
type SheetCloseProps = React.ComponentProps<typeof SheetPrimitive.Close>;
type SheetPortalProps = React.ComponentProps<typeof SheetPrimitive.Portal>;
type SheetOverlayProps = React.ComponentProps<typeof SheetPrimitive.Overlay>;
type SheetContentProps = React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: SheetSide;
  showCloseButton?: boolean;
};
type SheetHeaderProps = React.ComponentProps<"div">;
type SheetBodyProps = React.ComponentProps<"div">;
type SheetFooterProps = React.ComponentProps<"div">;
type SheetTitleProps = React.ComponentProps<typeof SheetPrimitive.Title>;
type SheetDescriptionProps = React.ComponentProps<
  typeof SheetPrimitive.Description
>;

/* ============================================================================
 * COMPONENTS
 * ========================================================================= */

/**
 * Sheet
 * Root component for sheet (drawer/slide-over) functionality
 * Built on Radix UI Dialog - provides modal drawer from screen edges
 */
function Sheet({ ...props }: SheetProps) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

/**
 * Sheet Trigger
 * Button or element that opens the sheet on click
 */
function SheetTrigger({ ...props }: SheetTriggerProps) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

/**
 * Sheet Close
 * Programmatic close trigger for the sheet
 */
function SheetClose({ ...props }: SheetCloseProps) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

/**
 * Sheet Portal
 * Renders sheet content in a portal (outside normal DOM hierarchy)
 */
function SheetPortal({ ...props }: SheetPortalProps) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

/**
 * Sheet Overlay
 * Semi-transparent backdrop that covers the screen
 * Supports backdrop blur on compatible browsers
 */
function SheetOverlay({ className, ...props }: SheetOverlayProps) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        [
          // Positioning
          "fixed inset-0 z-50",

          // Styling
          "bg-black/10",

          // Backdrop Blur (when supported)
          "supports-backdrop-filter:backdrop-blur-xs",

          // Transitions
          "duration-100",

          // Open Animations
          "data-open:animate-in",
          "data-open:fade-in-0",

          // Close Animations
          "data-closed:animate-out",
          "data-closed:fade-out-0",
        ].join(" "),
        className,
      )}
      {...props}
    />
  );
}

/**
 * Sheet Content
 * The sheet panel that slides in from the specified side
 * From the bottom, a grabber replaces the close button: slide it down to close
 */
function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  style,
  ...props
}: SheetContentProps) {
  // A sheet from the bottom closes by its grabber, never a ✕.
  const grabbed = side === "bottom" && showCloseButton;
  const keyboard = useKeyboardHeight();
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        data-grabbed={grabbed || undefined}
        style={{ "--keyboard": `${keyboard}px`, ...style } as React.CSSProperties}
        className={cn(
          [
            // Positioning
            "group/sheet fixed z-50",

            // Layout
            "flex flex-col gap-4 overscroll-contain",

            // Styling
            "bg-popover bg-clip-padding text-popover-foreground",
            "shadow-lg",

            // Typography
            "text-sm",

            // Transitions
            "transition duration-200 ease-in-out",

            // Side: Bottom
            "data-[side=bottom]:inset-x-0",
            // Above the phone's keyboard, when a field of the sheet opens it
            "data-[side=bottom]:bottom-[var(--keyboard)]",
            "data-[side=bottom]:h-auto",
            "data-[side=bottom]:max-h-[min(85svh,calc(100svh-var(--keyboard)-16px))]",
            "data-[side=bottom]:mx-auto data-[side=bottom]:max-w-lg",
            "data-[side=bottom]:rounded-t-3xl",
            "data-[side=bottom]:border-t",
            "data-[side=bottom]:pb-[max(0px,env(safe-area-inset-bottom)-var(--keyboard))]",
            // Slid down by the finger: already off screen
            "data-dragged-out:animate-none",
            "data-grabbed:gap-0",

            // Side: Left
            "data-[side=left]:inset-y-0",
            "data-[side=left]:left-0",
            "data-[side=left]:h-full",
            "data-[side=left]:w-3/4",
            "data-[side=left]:border-r",
            "data-[side=left]:pt-[env(safe-area-inset-top)] data-[side=left]:pb-[env(safe-area-inset-bottom)]",
            "data-[side=left]:sm:max-w-sm",

            // Side: Right
            "data-[side=right]:inset-y-0",
            "data-[side=right]:right-0",
            "data-[side=right]:h-full",
            "data-[side=right]:w-3/4",
            "data-[side=right]:border-l",
            "data-[side=right]:pt-[env(safe-area-inset-top)] data-[side=right]:pb-[env(safe-area-inset-bottom)]",
            "data-[side=right]:sm:max-w-sm",

            // Side: Top
            "data-[side=top]:inset-x-0",
            "data-[side=top]:top-0",
            "data-[side=top]:h-auto",
            "data-[side=top]:border-b",

            // Open Animations
            "data-open:animate-in",
            "data-open:fade-in-0",
            "data-[side=bottom]:data-open:slide-in-from-bottom-10",
            "data-[side=left]:data-open:slide-in-from-left-10",
            "data-[side=right]:data-open:slide-in-from-right-10",
            "data-[side=top]:data-open:slide-in-from-top-10",

            // Close Animations
            "data-closed:animate-out",
            "data-closed:fade-out-0",
            "data-[side=bottom]:data-closed:slide-out-to-bottom-10",
            "data-[side=left]:data-closed:slide-out-to-left-10",
            "data-[side=right]:data-closed:slide-out-to-right-10",
            "data-[side=top]:data-closed:slide-out-to-top-10",
          ].join(" "),
          className,
        )}
        {...props}
      >
        {children}
        {grabbed && <SheetGrabber />}
        {showCloseButton && !grabbed && (
          <SheetPrimitive.Close data-slot="sheet-close" asChild>
            <Button ghost iconOnly size="sm" className="absolute top-[calc(--spacing(3)+env(safe-area-inset-top))] right-3">
              <XIcon />
              <span className="sr-only">Fermer</span>
            </Button>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  );
}

/**
 * Sheet Header
 * Container for sheet title and description with consistent spacing
 */
function SheetHeader({ className, ...props }: SheetHeaderProps) {
  return (
    <div
      data-slot="sheet-header"
      className={cn(
        [
          // Layout
          "flex flex-col gap-0.5",

          // Spacing, under the grabber of a bottom sheet
          "p-4 pr-12",
          "group-data-grabbed/sheet:touch-none group-data-grabbed/sheet:pt-[32px] group-data-grabbed/sheet:pr-4 group-data-grabbed/sheet:select-none",
        ].join(" "),
        className,
      )}
      {...props}
    />
  );
}

/**
 * Sheet Body
 * What scrolls when the sheet is taller than the screen; the header and the
 * footer stay in place
 */
function SheetBody({ className, ...props }: SheetBodyProps) {
  return (
    <div
      data-slot="sheet-body"
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Sheet Footer
 * Container for sheet actions (buttons, etc.)
 * Automatically positioned at bottom with margin-top auto
 */
function SheetFooter({ className, ...props }: SheetFooterProps) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        [
          // Layout
          "mt-auto flex flex-col gap-2",

          // Spacing
          "p-4",
        ].join(" "),
        className,
      )}
      {...props}
    />
  );
}

/**
 * Sheet Title
 * Heading for the sheet content
 * Uses heading font with medium weight
 */
function SheetTitle({ className, ...props }: SheetTitleProps) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        [
          // Typography
          "font-heading text-base font-medium text-foreground",
        ].join(" "),
        className,
      )}
      {...props}
    />
  );
}

/**
 * Sheet Description
 * Explanatory text below the title
 */
function SheetDescription({ className, ...props }: SheetDescriptionProps) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

/* ============================================================================
 * EXPORTS
 * ========================================================================= */

export {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  type SheetBodyProps,
  type SheetCloseProps,
  type SheetContentProps,
  type SheetDescriptionProps,
  type SheetFooterProps,
  type SheetHeaderProps,
  type SheetOverlayProps,
  type SheetPortalProps,
  type SheetProps,
  type SheetSide,
  type SheetTitleProps,
  type SheetTriggerProps,
};
