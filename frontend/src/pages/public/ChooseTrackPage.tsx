import { useState } from "react";
import type { KeyboardEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronLeft, Clock } from "lucide-react";

import { Button } from "../../components/common";
import { Modal } from "../../components/common/Modal";
import { TrackArtwork } from "../../components/tracks/TrackArtwork";
import { tracks } from "../../data/landing";
import { useAuth } from "../../state/auth";
import type { TrackId } from "../../types/landing";

/**
 * Step 2 of the application: the learner picks a track. Reached from the
 * simulated sign-up flow; the chosen track is kept in this screen's state.
 */
export default function ChooseTrackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<TrackId | "">(() => {
    const preset = searchParams.get("track");
    return tracks.some((track) => track.id === preset) ? (preset as TrackId) : "";
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { pendingSignup, completeSignup } = useAuth();

  const selectedTrack = tracks.find((track) => track.id === selected);

  const selectTrack = (id: TrackId) => setSelected(id);

  const onCardKeyDown = (event: KeyboardEvent<HTMLElement>, id: TrackId) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectTrack(id);
    }
  };

  const confirmTrack = async () => {
    if (!selected) return;
    if (!pendingSignup) {
      setConfirmOpen(false);
      navigate(`/signup?track=${selected}`);
      return;
    }

    setBusy(true);
    setError("");
    const result = await completeSignup(selected);
    setBusy(false);

    if (!result.ok) {
      setError(result.error ?? "Your account could not be created. Try again.");
      return;
    }

    setConfirmOpen(false);
    navigate("/dashboard");
  };

  const handleApplyNow = () => {
    if (selectedTrack) {
      setConfirmOpen(true);
      return;
    }
    document.getElementById("track-options")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className="pick">
      <header className="pick-header">
        <div className="pick-shell pick-header__inner">
          <Link className="site-brand" to="/" aria-label="DILP home">
            <img
              className="site-brand__mark"
              src="/brand/dilp-mark.png"
              alt="DILP — Digital Innovation and Leadership Program"
            />
            <span className="site-brand__divider" aria-hidden="true" />
            <img
              className="site-brand__cedars"
              src="/brand/cedars-logo.png"
              alt="Cedars Productivity Centre"
            />
          </Link>
          <Button shape="pill" onClick={handleApplyNow}>
            Apply Now
          </Button>
        </div>
      </header>

      <main className="pick__main">
        <div className="pick-shell">
          <div className="pick__topline">
            <div className="pick__nav">
              <Link className="pick__back" to="/">
                <ChevronLeft size={16} aria-hidden="true" />
                Back
              </Link>
              <nav className="pick__crumbs" aria-label="Breadcrumb">
                <Link to="/">Home</Link>
                <span aria-hidden="true">/</span>
                <span>Apply</span>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Choose your track</span>
              </nav>
            </div>
            <p className="pick__step">Step 2 of 2: Choose Your Track</p>
          </div>

          <div className="pick__intro">
            <h1 className="pick__title">
              Pick the track that <span>matches</span> the work you want to do
            </h1>
            <p className="pick__lede">
              Choose a learning path. 12 Weeks &bull; Mon&ndash;Thu + Monthly Boss Level. Fully
              sponsored, no cost to you.
            </p>
          </div>

          <div
            className="pick__grid"
            id="track-options"
            role="radiogroup"
            aria-label="Learning tracks"
          >
            {tracks.map((track) => {
              const isSelected = selected === track.id;
              return (
                <article
                  key={track.id}
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={0}
                  className={`pick-card pick-card--${track.id}${
                    isSelected ? " pick-card--selected" : ""
                  }`}
                  onClick={() => selectTrack(track.id)}
                  onKeyDown={(event) => onCardKeyDown(event, track.id)}
                >
                  <div className="pick-card__art">
                    <TrackArtwork id={track.id} />
                  </div>

                  <div className="pick-card__body">
                    <h2 className="pick-card__name">{track.name}</h2>
                    <p className="pick-card__copy">{track.summary}</p>

                    <ul className="pick-card__tags">
                      {track.tags.map((tag) => (
                        <li key={tag} className="pick-card__tag">
                          {tag}
                        </li>
                      ))}
                    </ul>

                    <p className="pick-card__weeks">
                      <Clock size={15} aria-hidden="true" />
                      <span>
                        <strong>12 Weeks</strong>
                        <br />
                        Mon&ndash;Thu + Monthly Boss Level
                      </span>
                    </p>

                    <span
                      className={
                        isSelected ? "pick-card__cta is-selected" : "pick-card__cta"
                      }
                    >
                      {isSelected ? (
                        <>
                          Selected
                          <Check size={16} aria-hidden="true" />
                        </>
                      ) : (
                        "Select Track"
                      )}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </main>

      <AnimatePresence>
        {selectedTrack && (
          <motion.div
            className="pick-bar"
            initial={{ y: 90 }}
            animate={{ y: 0 }}
            exit={{ y: 90 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="pick-shell pick-bar__inner">
              <div className="pick-bar__label">
                <strong>{selectedTrack.name}</strong>
                <span>12 weeks &bull; fully sponsored</span>
              </div>
              <Button onClick={() => setConfirmOpen(true)}>Confirm my track</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        eyebrow="Track confirmed"
        title={selectedTrack ? `You're on the ${selectedTrack.name} track` : undefined}
      >
        <p className="pick__confirm-copy">
          {pendingSignup ? `Welcome, ${pendingSignup.firstName}. ` : ""}
          Your dashboard already holds the lessons, practice sets, project briefs and Boss Levels
          for {selectedTrack?.name} — starting with week 1.
        </p>
        {error && (
          <p className="auth__error" role="alert">
            {error}
          </p>
        )}
        <div className="pick__confirm-actions">
          <Button variant="gold" onClick={confirmTrack} disabled={busy}>
            {busy ? "Creating your account…" : "Go to my dashboard"}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setConfirmOpen(false);
              navigate("/");
            }}
          >
            Back to home
          </Button>
        </div>
      </Modal>
    </div>
  );
}
