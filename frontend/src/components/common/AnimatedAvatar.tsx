import type { TrackTone } from "../../types/landing";

/**
 * Animated learner avatar.
 *
 * An illustrated human character, drawn as inline SVG so it can blink, breathe
 * and celebrate. An uploaded photograph always wins; initials are the last
 * resort. There are no animals anywhere in this component.
 */

export type AvatarVariant = "female" | "male";
export type AvatarAccessory = "headset" | "glasses" | "cap" | "lanyard";
export type AvatarMood = "idle" | "happy" | "cheer";
export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

interface AnimatedAvatarProps {
  variant?: AvatarVariant;
  tone?: TrackTone;
  size?: AvatarSize;
  mood?: AvatarMood;
  name?: string;
  ring?: boolean;
  /** Uploaded photograph as a data URL. Takes priority over the illustration. */
  photo?: string;
  /** Shown instead of the illustration when no photograph or character exists. */
  initials?: string;
  /** An equipped store accessory, drawn over the face and head. */
  accessory?: AvatarAccessory;
  className?: string;
}

/** Maps a purchased store item to the accessory it draws. */
export function accessoryForItem(itemId?: string): AvatarAccessory | undefined {
  if (itemId === "accessory-headset") return "headset";
  if (itemId === "accessory-glasses") return "glasses";
  if (itemId === "accessory-cap") return "cap";
  if (itemId === "chest-silver-lanyard") return "lanyard";
  return undefined;
}

function AccessoryOverlay({ accessory }: { accessory: AvatarAccessory }) {
  return (
    <svg className="aa__accessory" viewBox="0 0 120 120" aria-hidden="true">
      {accessory === "headset" && (
        <g>
          <path className="aa__acc-band" d="M33 56a27 27 0 0 1 54 0" />
          <rect className="aa__acc-headset" x="26" y="52" width="9" height="18" rx="4" />
          <rect className="aa__acc-headset" x="85" y="52" width="9" height="18" rx="4" />
          <path className="aa__acc-cord" d="M30 69c0 8 4 12 10 14" />
        </g>
      )}
      {accessory === "glasses" && (
        <g>
          <rect className="aa__acc-glass" x="40" y="50.5" width="17" height="13" rx="6" />
          <rect className="aa__acc-glass" x="63" y="50.5" width="17" height="13" rx="6" />
          <path className="aa__acc-frame" d="M57 56.5h6" />
          <path className="aa__acc-frame" d="M40 55l-7-3M80 55l7-3" />
        </g>
      )}
      {accessory === "cap" && (
        <g>
          <path className="aa__acc-cap" d="M34 44c1-15 12-24 26-24s25 9 26 24z" />
          <path className="aa__acc-cap-brim" d="M34 44h30c9 0 14 3 16 7H34z" />
          <circle className="aa__acc-cap-brim" cx="60" cy="21" r="2.6" />
        </g>
      )}
      {accessory === "lanyard" && (
        <g>
          <path className="aa__acc-lanyard" d="M48 91l12 18 12-18" />
          <rect className="aa__acc-cap" x="54" y="104" width="12" height="9" rx="2" />
        </g>
      )}
    </svg>
  );
}

function initialsFrom(name?: string): string {
  if (!name) return "";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function AnimatedAvatar({
  variant = "female",
  tone = "blue",
  size = "md",
  mood = "idle",
  name,
  ring = false,
  photo,
  initials,
  accessory,
  className,
}: AnimatedAvatarProps) {
  const classes = [
    "aa",
    `aa--${size}`,
    `aa--${tone}`,
    `aa--${mood}`,
    `aa--${variant}`,
    ring ? "aa--ring" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const label = name ? `${name}'s avatar` : "Learner avatar";
  const fallback = initials ?? initialsFrom(name);

  if (photo) {
    return (
      <span className={classes} title={name} role="img" aria-label={label}>
        <img className="aa__photo" src={photo} alt="" />
        {accessory && <AccessoryOverlay accessory={accessory} />}
      </span>
    );
  }

  if (!name && fallback) {
    return (
      <span className={classes} title={name} role="img" aria-label={label}>
        <span className="aa__initials" aria-hidden="true">
          {fallback}
        </span>
      </span>
    );
  }

  return (
    <span className={classes} title={name} role="img" aria-label={label}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <g className="aa__float">
          <ellipse className="hp__shadow" cx="60" cy="117" rx="26" ry="3.6" />

          {variant === "female" && (
            <path
              className="hp__hair-back"
              d="M31 56c0-20 13-33 29-33s29 13 29 33v40c0 7-8 10-13 4V62H44v38c-5 6-13 3-13-4z"
            />
          )}

          {/* shoulders and neck */}
          <path className="hp__shirt" d="M17 120c2-17 18-28 43-28s41 11 43 28z" />
          <path className="hp__shirt-shade" d="M60 92c5 0 9 1 13 3l-13 25-13-25c4-2 8-3 13-3z" />
          <path className="hp__neck" d="M50 76h20v18c0 6-20 6-20 0z" />
          <path className="hp__collar" d="M49 92l11 13 11-13 6 4-17 20-17-20z" />
          <circle className="hp__badge" cx="60" cy="110" r="3.4" />

          {/* ears and head */}
          <circle className="hp__skin-shade" cx="34" cy="57" r="6" />
          <circle className="hp__skin-shade" cx="86" cy="57" r="6" />
          <circle className="hp__skin" cx="60" cy="54" r="25" />

          {/* hair */}
          {variant === "female" ? (
            <>
              <path
                className="hp__hair"
                d="M35 53c0-16 10-27 25-27s25 11 25 27c-3-5-6-9-8-13-8 8-27 10-35 5-3 2-5 5-7 8z"
              />
              <path className="hp__hair" d="M34 50c-3 9-4 17-2 25 2-8 3-15 5-21z" />
              <path className="hp__hair" d="M86 50c3 9 4 17 2 25-2-8-3-15-5-21z" />
            </>
          ) : (
            <path
              className="hp__hair"
              d="M35 52c0-16 11-26 25-26s25 10 25 26c-4-3-8-6-10-11-7 5-21 7-31 3-4 2-7 5-9 8z"
            />
          )}

          {/* face */}
          <g className="hp__eyes">
            <ellipse className="hp__eye" cx="50" cy="57" rx="2.8" ry="3.4" />
            <ellipse className="hp__eye" cx="70" cy="57" rx="2.8" ry="3.4" />
            <circle className="hp__glint" cx="51" cy="55.6" r="1" />
            <circle className="hp__glint" cx="71" cy="55.6" r="1" />
          </g>
          <g className="hp__eye-happy">
            <path d="M45 58c2-4 8-4 10 0" />
            <path d="M65 58c2-4 8-4 10 0" />
          </g>

          <path className="hp__brow" d="M45 49c3-2 7-2 9 0" />
          <path className="hp__brow" d="M66 49c2-2 6-2 9 0" />
          <path className="hp__nose" d="M60 60v5c0 1 1 2 2 2" />

          <path className="hp__smile" d="M53 68c2 3 12 3 14 0" />
          <ellipse className="hp__mouth" cx="60" cy="70" rx="4.4" ry="3.6" />

          <circle className="hp__cheek" cx="40" cy="65" r="4.4" />
          <circle className="hp__cheek" cx="80" cy="65" r="4.4" />
        </g>
      </svg>
      {accessory && <AccessoryOverlay accessory={accessory} />}
      <span className="aa__spark" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
    </span>
  );
}

/** Convenience map so callers never guess which character belongs to a gender. */
export function avatarVariantFor(gender: "female" | "male"): AvatarVariant {
  return gender === "male" ? "male" : "female";
}
