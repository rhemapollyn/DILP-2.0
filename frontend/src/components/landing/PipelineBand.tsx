import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import { pipeline } from "../../data/landing";

const copy: Record<string, string> = {
  learn: "Work through a focused lesson: a short explanation, a real example and one idea you can use today.",
  practise: "Try it immediately in the built-in practice space — code editor, dataset or design brief.",
  build: "Apply the skill to a project that looks like the work a junior hire would actually be given.",
  submit: "Send your work with one sentence on the decisions you took. No guessing what reviewers want.",
  "receive feedback": "A facilitator marks your work against the brief and tells you exactly what to improve.",
  progress: "Pass the stage and the next week unlocks. XP, coins and your level move with you.",
};

const HOLD_MS = 2600;

/**
 * Six stages of the learning loop, shown one at a time. Each stage enters,
 * holds, then leaves before the next arrives — the sequence never sits as a
 * static row. It pauses when off-screen or when the tab is hidden.
 */
export function PipelineBand() {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduceMotion || !inView) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setActive((current) => (current + 1) % pipeline.length);
    }, HOLD_MS);
    return () => window.clearInterval(timer);
  }, [reduceMotion, inView]);

  const stage = pipeline[active];

  return (
    <section
      className="pipeline-section"
      id="how-it-works"
      aria-labelledby="pipeline-title"
      ref={sectionRef}
    >
      <div className="landing__container">
        <div className="section-head">
          <div>
            <p className="section-kicker">The learning loop</p>
            <h2 className="section-title" id="pipeline-title">
              One continuous process, repeated every week
            </h2>
          </div>
          <p className="pipeline__count" aria-live="polite">
            Stage {active + 1} of {pipeline.length}
          </p>
        </div>

        <div className="pipeline">
          <div className="pipeline__rail" aria-hidden="true">
            <motion.span
              className="pipeline__rail-fill"
              animate={{ width: `${((active + 1) / pipeline.length) * 100}%` }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>

          <div className="pipeline__stage">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={stage.label}
                className="pipeline__card"
                initial={reduceMotion ? false : { opacity: 0, x: 64, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -64, scale: 0.96 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="pipeline__num" aria-hidden="true">
                  {stage.number}
                </span>
                <div className="pipeline__body">
                  <strong>{stage.label}</strong>
                  <p>{copy[stage.label.toLowerCase()] ?? ""}</p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <ol className="pipeline__dots">
            {pipeline.map((step, index) => (
              <li key={step.label}>
                <span
                  className={index === active ? "pipeline__dot is-active" : "pipeline__dot"}
                  aria-hidden="true"
                />
                <span className="pipeline__dot-label">{step.label}</span>
              </li>
            ))}
          </ol>

          {reduceMotion && (
            <p className="pipeline__note">
              The loop is cycling slowly because reduced motion is enabled in your system settings.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
