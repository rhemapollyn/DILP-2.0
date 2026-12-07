import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Code2 } from "lucide-react";

import { cohortStats } from "../../data/landing";
import { Avatar } from "../common/Avatar";
import { Button } from "../common/Button";

interface HeroProps {
  onGetStarted: () => void;
  onExploreTracks: () => void;
}

const words = ["Learn.", "Build.", "Lead."];

const xpCoins = [
  { className: "xp-coin xp-coin--a", label: "XP" },
  { className: "xp-coin xp-coin--b", label: "XP" },
  { className: "xp-coin xp-coin--c", label: "XP" },
  { className: "xp-coin xp-coin--d", label: "XP" },
  { className: "xp-coin xp-coin--e", label: "XP" },
];

/** The three-word slogan, with the gold highlight travelling between words. */
function AnimatedSlogan() {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setActive((current) => (current + 1) % words.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  return (
    <h1 className="hero__title slogan" id="hero-title">
      {words.map((word, index) => (
        <span key={word} className={index === active ? "slogan__word is-live" : "slogan__word"}>
          {index > 0 && <span aria-hidden="true"> </span>}
          {index === active && (
            <motion.span
              layoutId="slogan-highlight"
              className="slogan__highlight"
              aria-hidden="true"
              transition={{ type: "spring", stiffness: 260, damping: 30, mass: 0.7 }}
            />
          )}
          <span className="slogan__text">{word}</span>
        </span>
      ))}
    </h1>
  );
}

export function Hero({ onGetStarted, onExploreTracks }: HeroProps) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="landing__container hero__grid">
        <div className="hero__copy">
          <AnimatedSlogan />

          <p className="hero__lede">
            The 3-month digital academy in Bonny Island, delivered by Cedars Productivity
            Centre for early-career tech talent.
          </p>

          <div className="hero__actions">
            <Button variant="gold" size="lg" shape="pill" onClick={onGetStarted}>
              Get Started
            </Button>
            <Button
              size="lg"
              shape="pill"
              variant="secondary"
              onClick={onExploreTracks}
              iconRight={<ArrowRight size={17} />}
            >
              Explore Tracks
            </Button>
          </div>

          <ul className="hero__proof">
            <li>A project every week</li>
            <li>Feedback before the next stage</li>
            <li>Certificate on completion</li>
          </ul>
        </div>

        <div className="hero__visual">
          <div className="hero__photo-wrap">
            <img
              className="hero__photo"
              src="/assets/images/cohort-group.jpg"
              alt="DILP learners and facilitators gathered together after a session at Cedars Productivity Centre"
            />

            <span className="hero__widget" aria-hidden="true">
              <Code2 size={20} />
            </span>

            <AnimatePresence>
              <span className="hero__pill">
                <Avatar name="Data Analytics" size="sm" />
                <span className="hero__pill-text">
                  <strong>200+</strong>
                  <small>Data Analytics</small>
                </span>
              </span>
            </AnimatePresence>

            {xpCoins.map((coin) => (
              <span key={coin.className} className={coin.className} aria-hidden="true">
                {coin.label}
              </span>
            ))}

            <span className="hero__spark hero__spark--one" aria-hidden="true" />
            <span className="hero__spark hero__spark--two" aria-hidden="true" />
          </div>

          <div className="hero__stats">
            {cohortStats.map((stat) => (
              <div className="hero__stat" key={stat.label}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>

          <span className="hero__coin" aria-hidden="true">
            XP
          </span>
        </div>
      </div>
    </section>
  );
}
