import * as React from "react";

import { cn } from "../lib/utils";

/* ============================================================================
 * TYPES
 * ========================================================================= */

type SkeletonProps = React.ComponentProps<"div">;

/* ============================================================================
 * COMPONENT
 * ========================================================================= */

/**
 * Skeleton
 * Placeholder loading state with pulse animation
 * Used to indicate content that is currently loading
 */
function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        [
          // Animation
          "animate-pulse motion-reduce:animate-none",

          // Styling
          "rounded-md bg-muted",
        ].join(" "),
        className,
      )}
      {...props}
    />
  );
}

/* ============================================================================
 * EXPORTS
 * ========================================================================= */

type SkeletonListProps = React.ComponentProps<"div"> & {
  rows?: number;
  /** Read by screen readers in place of the shapes. */
  label?: string;
};

/** Rows still loading, at the size they will have. */
function SkeletonList({
  rows = 3,
  label = "Chargement",
  className,
  ...props
}: SkeletonListProps) {
  return (
    <div
      role="status"
      aria-label={label}
      data-slot="skeleton-list"
      className={cn("w-full divide-y divide-border", className)}
      {...props}
    >
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="flex min-h-14 items-center justify-between gap-6 py-2"
        >
          <Skeleton className={cn("h-4", index % 2 ? "w-1/3" : "w-1/2")} />
          <Skeleton className="h-4 w-1/5" />
        </div>
      ))}
    </div>
  );
}

export { Skeleton, SkeletonList, type SkeletonListProps, type SkeletonProps };
