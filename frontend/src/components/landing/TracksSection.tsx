import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { BarChart3, Code2, PenTool, Server, ShieldCheck } from "lucide-react";

import { tracks } from "../../data/landing";
import type { TrackId } from "../../types/landing";
import { TrackArtwork } from "../tracks/TrackArtwork";

const icons: Record<TrackId, LucideIcon> = {
  frontend: Code2,
  backend: Server,
  data: BarChart3,
  product: PenTool,
  cyber: ShieldCheck,
};

const detail: Record<TrackId, { lead: string; outcome: string }> = {
  frontend: {
    lead: "React, TypeScript and modern CSS",
    outcome: "Ship a responsive, accessible product interface",
  },
  backend: {
    lead: "Python, FastAPI and PostgreSQL",
    outcome: "Design the API and data model behind a product",
  },
  data: {
    lead: "SQL, Python and visual storytelling",
    outcome: "Turn a messy dataset into a defensible answer",
  },
  product: {
    lead: "Research, wireframes and prototyping",
    outcome: "Design and test a solution people can use",
  },
  cyber: {
    lead: "Networks, identity and threat defence",
    outcome: "Assess a small organisation and write the plan",
  },
};

const ROTATE_MS = 30000;

interface TracksSectionProps {
  onSelectTrack: (track: TrackId) => void;
}

/**
 * Five track cards. One card is emphasised at a time on a timer, but every card
 * is visible, clickable and keyboard-reachable straight away; hovering, focusing
 * or clicking pauses the rotation.
 */
export function TracksSection({ onSelectTrack }: TracksSectionProps) {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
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
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduceMotion || paused || !inView) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setActive((current) => (current + 1) % tracks.length);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [reduceMotion, paused, inView]);

  const step = (direction: number) => {
    setPaused(true);
    setActive((current) => (current + direction + tracks.length) % tracks.length);
  };

  const activeTrack = tracks[active];

  return (
    <section
      className="tracks"
      id="tracks"
      aria-labelledby="tracks-title"
      ref={sectionRef}
    >
      <div className="landing__container">
        <div className="section-head">
          <div>
            <p className="section-kicker">Five career tracks</p>
            <h2 className="section-title" id="tracks-title">
              Choose the craft you want to be hired for
            </h2>
            <p className="section-lede">
              Twelve weeks per track. One project every week, reviewed by a facilitator before
              the next stage unlocks.
            </p>
          </div>

          <div className="tracks__nav">
            <button
              type="button"
              className="tracks__arrow"
              aria-label="Show previous track"
              onClick={() => step(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="tracks__arrow"
              aria-label="Show next track"
              onClick={() => step(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div
          className="tracks__grid"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {tracks.map((track, index) => {
            const Icon = icons[track.id];
            const isActive = index === active;
            return (
              <button
                key={track.id}
                type="button"
                className={`tcard tcard--${track.tone}${isActive ? " is-active" : ""}`}
                aria-label={`Explore the ${track.name} track`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => {
                  setActive(index);
                  setPaused(true);
                  onSelectTrack(track.id);
                }}
              >
                <span className="tcard__shine" aria-hidden="true" />
                <span className="tcard__top">
                  <span className="tcard__icon" aria-hidden="true">
                    <Icon size={19} strokeWidth={2.1} />
                  </span>
                  <span className="tcard__weeks">
                    <Clock size={12} aria-hidden="true" />
                    {track.weeks} weeks
                  </span>
                </span>

                <span className="tcard__art" aria-hidden="true">
                  <TrackArtwork id={track.id} />
                </span>

                <span className="tcard__name">{track.name}</span>
                <span className="tcard__blurb">{track.blurb}</span>

                <span className="tcard__tags">
                  {track.tags.map((tag) => (
                    <span key={tag} className="tcard__tag">
                      {tag}
                    </span>
                  ))}
                </span>

                <span className="tcard__foot">
                  <span className="tcard__cta">
                    Explore track <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="tracks__dots" role="tablist" aria-label="Track showcase">
          {tracks.map((track, index) => (
            <button
              key={track.id}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-label={track.name}
              className={index === active ? "tracks__dot is-active" : "tracks__dot"}
              onClick={() => {
                setActive(index);
                setPaused(true);
              }}
            />
          ))}
        </div>

        <div className="tracks__spotlight" aria-live="polite">
          <span className={`tracks__spotlight-dot tone-${activeTrack.tone}`} aria-hidden="true" />
          <p>
            <strong>{activeTrack.name}</strong>
            <span>{detail[activeTrack.id].lead}</span>
            <em>{detail[activeTrack.id].outcome}</em>
          </p>
          <button
            type="button"
            className="tracks__spotlight-link"
            onClick={() => onSelectTrack(activeTrack.id)}
          >
            Start this track <ArrowRight size={14} />
          </button>
        </div>

        {reduceMotion && (
          <p className="tracks__note">Automatic rotation is off because motion is reduced.</p>
        )}
      </div>
    </section>
  );
}
