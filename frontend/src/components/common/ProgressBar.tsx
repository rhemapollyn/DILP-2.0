import { motion } from "framer-motion";

export type ProgressTone = "blue" | "gold" | "mint";
export type ProgressSize = "sm" | "md" | "lg";

export interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: ProgressTone;
  size?: ProgressSize;
  label: string;
  className?: string;
}

/** Rounded XP / completion meter with a soft highlight on the filled bar. */
export function ProgressBar({
  value,
  max = 100,
  tone = "blue",
  size = "md",
  label,
  className,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = (clamped / safeMax) * 100;

  const classes = [
    "progress",
    tone !== "blue" && `progress--${tone}`,
    size !== "md" && `progress--${size}`,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={classes}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
    >
      <motion.span
        className="progress__bar"
        initial={{ width: 0 }}
        animate={{ width: `${percent}%` }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}
