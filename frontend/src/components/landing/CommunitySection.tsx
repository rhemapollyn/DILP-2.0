import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { testimonials } from "../../data/landing";
import { Avatar } from "../common/Avatar";
import { IconButton } from "../common/Button";
import { useMediaQuery } from "../../hooks/useMediaQuery";

const ROTATE_MS = 9000;

/** Community strip: cohort photo, "in their own words" label and rotating quotes. */
export function CommunitySection() {
  const isNarrow = useMediaQuery("(max-width: 860px)");
  const reduceMotion = useReducedMotion();
  const perPage = isNarrow ? 1 : 2;
  const totalPages = Math.ceil(testimonials.length / perPage);
  const [page, setPage] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setPage(0);
  }, [perPage]);

  useEffect(() => {
    if (reduceMotion || paused || totalPages < 2) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setPage((current) => (current + 1) % totalPages);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [paused, reduceMotion, totalPages]);

  const visible = testimonials.slice(page * perPage, page * perPage + perPage);
  const goNext = () => setPage((current) => (current + 1) % totalPages);
  const goPrev = () => setPage((current) => (current - 1 + totalPages) % totalPages);

  return (
    <section className="community" id="community" aria-labelledby="community-title">
      <div className="landing__container community__grid">
        <img
          className="community__photo"
          src="/assets/images/classroom-session.jpg"
          alt="A DILP facilitator presenting to learners during a classroom session"
          loading="lazy"
        />

        <div className="community__words">
          <h2 id="community-title">
            In their
            <br />
            own words
          </h2>
          <span className="community__rule" aria-hidden="true" />
        </div>

        <div
          className="community__quotes"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          aria-roledescription="carousel"
          aria-label="Learner testimonials"
        >
          <motion.div
            key={`${page}-${perPage}`}
            className="community__quote-row"
            initial={reduceMotion ? false : { opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            {visible.map((testimonial) => (
              <article className="quote-card" key={testimonial.id}>
                <span className="quote-card__mark" aria-hidden="true">
                  &ldquo;
                </span>
                <p className="quote-card__text">{testimonial.quote}</p>
                <footer className="quote-card__person">
                  <Avatar name={testimonial.name} size="sm" />
                  <span className="quote-card__identity">
                    <strong>{testimonial.name}</strong>
                    <small>{testimonial.role}</small>
                  </span>
                </footer>
              </article>
            ))}
          </motion.div>

          <div className="community__nav-group">
            <IconButton label="Show previous testimonials" className="community__nav" onClick={goPrev}>
              <ChevronLeft size={18} />
            </IconButton>
            <IconButton label="Show next testimonials" className="community__nav" onClick={goNext}>
              <ChevronRight size={18} />
            </IconButton>
          </div>
        </div>

        <p className="community__disclaimer">
          Demonstration quotes for this prototype — not statements from real learners or
          endorsements by Cedars Productivity Centre.
        </p>
      </div>
    </section>
  );
}
