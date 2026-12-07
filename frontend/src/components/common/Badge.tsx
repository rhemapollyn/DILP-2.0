import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "blue" | "gold" | "mint" | "peach" | "navy";

export interface BadgeProps {
  tone?: BadgeTone;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Small status pill for levels, streaks, tags and track labels. */
export function Badge({ tone = "neutral", icon, className, children }: BadgeProps) {
  const classes = ["badge", tone !== "neutral" && `badge--${tone}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes}>
      {icon}
      {children}
    </span>
  );
}
