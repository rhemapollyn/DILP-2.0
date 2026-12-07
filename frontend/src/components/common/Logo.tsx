export interface DilpLogoProps {
  showTag?: boolean;
  light?: boolean;
  className?: string;
}

/** DILP mark + wordmark. Uses the supplied logo artwork, never a text recreation. */
export function DilpLogo({ showTag = true, light = false, className }: DilpLogoProps) {
  return (
    <span
      className={["dilp-logo", light && "dilp-logo--light", className]
        .filter(Boolean)
        .join(" ")}
    >
      <img className="dilp-logo__mark" src="/brand/dilp-tile.png" alt="DILP" />
      <span className="dilp-logo__word">
        <span className="dilp-logo__name">DILP</span>
        {showTag && <span className="dilp-logo__tag">Learn · Practise · Build</span>}
      </span>
    </span>
  );
}

export interface CedarsLogoProps {
  plain?: boolean;
  className?: string;
}

/** Cedars Productivity Centre logo, shown on a light plaque unless plain. */
export function CedarsLogo({ plain = false, className }: CedarsLogoProps) {
  return (
    <span
      className={["cedars-logo", plain && "cedars-logo--plain", className]
        .filter(Boolean)
        .join(" ")}
    >
      <img src="/brand/cedars-logo.png" alt="Cedars Productivity Centre" />
    </span>
  );
}
