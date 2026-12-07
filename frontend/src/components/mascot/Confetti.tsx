import { useMemo } from "react";

/**
 * Lightweight confetti burst for genuine milestones only (lesson completion,
 * assessment pass, Boss Level, graduation). Pure CSS animation, no dependency.
 */
export function Confetti({ show, count = 26 }: { show: boolean; count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => ({
        id: index,
        left: (index * 37 + 11) % 100,
        delay: (index % 7) * 0.07,
        duration: 1.5 + ((index * 13) % 9) / 10,
        rotate: (index * 47) % 360,
        tone: ["blue", "gold", "mint", "peach"][index % 4],
        drift: ((index % 5) - 2) * 18,
      })),
    [count],
  );

  if (!show) return null;

  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className={`confetti__piece confetti__piece--${piece.tone}`}
          style={{
            left: `${piece.left}%`,
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
            transform: `rotate(${piece.rotate}deg) translateX(${piece.drift}px)`,
          }}
        />
      ))}
    </div>
  );
}
