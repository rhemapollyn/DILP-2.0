import { forwardRef } from "react";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import type { HTMLMotionProps } from "framer-motion";

export type ButtonVariant =
  | "primary"
  | "gold"
  | "secondary"
  | "soft"
  | "mint"
  | "ghost"
  | "danger";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonShape = "rounded" | "pill" | "circle";

export interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  block?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
  children?: ReactNode;
}

/**
 * The DILP action button: rounded, raised, with a thick bottom edge that
 * compresses on press. Sizes, shapes and tones come from the token system.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    shape = "rounded",
    block = false,
    icon,
    iconRight,
    className,
    children,
    ...rest
  },
  ref,
) {
  const classes = [
    "btn",
    variant !== "primary" && `btn--${variant}`,
    size !== "md" && `btn--${size}`,
    shape !== "rounded" && `btn--${shape}`,
    block && "btn--block",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.button
      ref={ref}
      type="button"
      className={classes}
      whileTap={{ y: 3 }}
      transition={{ duration: 0.1, ease: "easeOut" }}
      {...rest}
    >
      {icon}
      {children}
      {iconRight}
    </motion.button>
  );
});

export interface IconButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  label: string;
  children: ReactNode;
}

/** Compact square action used for bell, settings, close and carousel arrows. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, className, children, ...rest },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type="button"
      aria-label={label}
      className={["icon-btn", className].filter(Boolean).join(" ")}
      whileTap={{ y: 2 }}
      transition={{ duration: 0.1 }}
      {...rest}
    >
      {children}
    </motion.button>
  );
});
