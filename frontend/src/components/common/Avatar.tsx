export type AvatarSize = "sm" | "md" | "lg";

export interface AvatarProps {
  name: string;
  src?: string;
  size?: AvatarSize;
  className?: string;
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

/** Learner / facilitator avatar with an initials fallback. */
export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  const classes = ["avatar", size !== "md" && `avatar--${size}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes} title={name}>
      {src ? <img src={src} alt={name} /> : <span aria-hidden="true">{initials(name)}</span>}
    </span>
  );
}
