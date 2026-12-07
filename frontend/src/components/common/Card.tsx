import type { HTMLAttributes, ReactNode } from "react";

export type CardTone = "default" | "blue" | "cream" | "navy";
export type CardPadding = "default" | "flush" | "tight" | "roomy";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
  padding?: CardPadding;
  interactive?: boolean;
  children: ReactNode;
}

/** White rounded panel used for every content block across the platform. */
export function Card({
  tone = "default",
  padding = "default",
  interactive = false,
  className,
  children,
  ...rest
}: CardProps) {
  const classes = [
    "card",
    tone !== "default" && `card--${tone}`,
    padding !== "default" && `card--${padding}`,
    interactive && "card--interactive",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} {...rest}>
      {children}
    </div>
  );
}
