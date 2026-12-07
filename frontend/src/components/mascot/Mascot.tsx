/**
 * DILP's learning mascot: an illustrated puppy, drawn as inline SVG so the same
 * character can react to what the learner is doing. Mood changes the face, pose
 * and animation together. Puppies are mascots only; learner identities use
 * AnimatedAvatar.
 */

export type MascotMood =
  | "happy"
  | "excited"
  | "thinking"
  | "curious"
  | "encouraging"
  | "celebrating"
  | "surprised"
  | "confused"
  | "congratulating"
  | "cheering";

export type MascotSize = "xs" | "sm" | "md" | "lg";

interface MascotProps {
  mood?: MascotMood;
  size?: MascotSize;
  say?: string;
  className?: string;
}

export function Mascot({ mood = "happy", size = "md", say, className }: MascotProps) {
  const classes = ["ms", `ms--${mood}`, `ms--${size}`, className].filter(Boolean).join(" ");

  return (
    <span className={classes}>
      {say && <span className="ms__bubble">{say}</span>}
      <svg viewBox="0 0 200 200" role="img" aria-label={`DILP puppy, ${mood}`}>
        <g className="ms__body">
          <ellipse className="ms__ground" cx="100" cy="186" rx="46" ry="7" />

          <g className="ms__tail">
            <path className="ms__tail-shape" d="M148 146c18-4 26-14 24-28" />
          </g>

          <ellipse className="ms__torso" cx="100" cy="160" rx="38" ry="30" />
          <ellipse className="ms__belly" cx="100" cy="168" rx="23" ry="18" />
          <ellipse className="ms__paw" cx="76" cy="182" rx="12" ry="7" />
          <ellipse className="ms__paw" cx="124" cy="182" rx="12" ry="7" />

          <path className="ms__collar" d="M72 136c16 8 40 8 56 0l3 9c-18 9-44 9-62 0z" />
          <circle className="ms__tag" cx="100" cy="145" r="6" />

          <g className="ms__ears">
            <path
              className="ms__ear"
              d="M56 70c-16-6-28 2-30 18-2 14 8 24 20 24 8 0 14-4 18-10z"
            />
            <path
              className="ms__ear"
              d="M144 70c16-6 28 2 30 18 2 14-8 24-20 24-8 0-14-4-18-10z"
            />
            <path
              className="ms__ear-inner"
              d="M54 82c-9-2-15 2-16 11-1 8 4 14 11 14 5 0 8-2 10-6z"
            />
            <path
              className="ms__ear-inner"
              d="M146 82c9-2 15 2 16 11 1 8-4 14-11 14-5 0-8-2-10-6z"
            />
          </g>

          <ellipse className="ms__head" cx="100" cy="82" rx="46" ry="42" />
          <path className="ms__cap" d="M58 62c4-20 20-32 42-32s38 12 42 32z" />
          <path className="ms__cap-brim" d="M94 60h52c8 0 8 9 0 9H94z" />
          <circle className="ms__cap-dot" cx="100" cy="36" r="5" />

          <ellipse className="ms__muzzle" cx="100" cy="104" rx="24" ry="18" />
          <ellipse className="ms__nose" cx="100" cy="94" rx="7.5" ry="6" />
          <path className="ms__mouth" d="M90 102c3 7 17 7 20 0" />
          <ellipse className="ms__mouth-open" cx="100" cy="108" rx="8" ry="7" />
          <path className="ms__tongue" d="M96 111c0 7 8 7 8 0z" />

          <g className="ms__eyes ms__eyes--open">
            <ellipse className="ms__eye" cx="82" cy="78" rx="6.5" ry="8" />
            <ellipse className="ms__eye" cx="118" cy="78" rx="6.5" ry="8" />
            <circle className="ms__glint" cx="84" cy="75" r="2.2" />
            <circle className="ms__glint" cx="120" cy="75" r="2.2" />
          </g>
          <g className="ms__eyes ms__eyes--happy">
            <path className="ms__eye-arc" d="M74 80c3-6 13-6 16 0" />
            <path className="ms__eye-arc" d="M110 80c3-6 13-6 16 0" />
          </g>

          <g className="ms__brows">
            <path className="ms__brow" d="M72 64c4-4 12-4 16 0" />
            <path className="ms__brow" d="M112 64c4-4 12-4 16 0" />
          </g>

          <ellipse className="ms__cheek" cx="64" cy="98" rx="7" ry="5" />
          <ellipse className="ms__cheek" cx="136" cy="98" rx="7" ry="5" />

          <g className="ms__extra ms__extra--star">
            <path d="M164 40l3.5 9 9 3.5-9 3.5-3.5 9-3.5-9-9-3.5 9-3.5z" />
          </g>
          <g className="ms__extra ms__extra--thought">
            <circle cx="162" cy="44" r="9" />
            <circle cx="150" cy="58" r="5" />
            <circle cx="142" cy="66" r="2.6" />
          </g>
          <g className="ms__extra ms__extra--question">
            <path d="M156 34c8-6 20 0 18 8-2 7-9 7-9 13" />
            <circle cx="165" cy="62" r="2.4" />
          </g>
          <g className="ms__extra ms__extra--sweat">
            <path d="M40 54c6 8 9 12 9 16a9 9 0 1 1-18 0c0-4 3-8 9-16z" />
          </g>
        </g>
      </svg>
    </span>
  );
}

/** Short, in-character lines for the puppy, so reactions are never generic. */
export const mascotLines = {
  correct: [
    "Yes! That is exactly it.",
    "Clean answer. That is the thinking I want to see.",
    "You got it — and you can explain why.",
  ],
  incorrect: [
    "Not quite — read the explanation, then try once more.",
    "Close. Look at the part that surprised you.",
    "That is a common trap. The hint below shows the way through.",
  ],
  lesson: [
    "Lesson banked. Let's keep the streak alive.",
    "That is another one down. Your future self says thanks.",
  ],
  graduation: "You did the work. This is yours.",
} as const;
