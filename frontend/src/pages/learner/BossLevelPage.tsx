import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Lock,
  Loader2,
  Send,
  Swords,
  Trophy,
} from "lucide-react";

import { Button } from "../../components/common";
import { Mascot } from "../../components/mascot/Mascot";
import { FinalBossRunner } from "../../components/learner/FinalBossRunner";
import { getBossLevel } from "../../data/boss";
import { finalBossProjects } from "../../data/finalBoss";
import { learnerApi } from "../../services/learnerApi";
import { useLearner } from "../../state/LearnerProvider";
import { useAuth } from "../../state/auth";

export default function BossLevelPage() {
  const { month } = useParams();
  const number = Number(month);
  const { trackId, track, bossResult, bossUnlocked, bossReady, submitBoss, assessmentResult, toast } =
    useLearner();
  const { account } = useAuth();
  const isDemo = account?.plan === "demo";
  const finalProject = finalBossProjects[trackId];
  const level = getBossLevel(trackId, number);
  const [link, setLink] = useState(isDemo ? finalProject.evidenceLink : "");
  const [note, setNote] = useState(isDemo ? finalProject.note : "");
  const [submitting, setSubmitting] = useState(false);
  const [buildCleared, setBuildCleared] = useState(false);

  if (!level) {
    return (
      <div className="panel">
        <h1>Boss Level not found</h1>
        <Link className="btn btn--soft" to="/boss">
          <ArrowLeft size={16} /> Back to Boss Mode
        </Link>
      </div>
    );
  }

  const result = bossResult(level.month);
  const unlocked = bossUnlocked(level.month);
  const ready = bossReady(level.month);
  const assessment = assessmentResult(level.month * 4);

  if (!result?.passed && !(unlocked && ready)) {
    return (
      <div className="locked-page panel">
        <span className="locked-page__icon">
          <Lock size={26} />
        </span>
        <p className="eyebrow">
          Level {level.month} · {level.name}
        </p>
        <h1>This Boss Level is locked</h1>
        <p className="page-lede">
          {!unlocked
            ? `Clear Level ${level.month - 1} to open this challenge.`
            : `Pass the Month ${level.month} assessment (week ${level.month * 4}) to open this challenge.`}
        </p>
        <div className="locked-page__actions">
          {unlocked ? (
            <Link className="btn btn--gold" to={`/assessments/${level.month * 4}`}>
              Go to week {level.month * 4} assessment
            </Link>
          ) : (
            <Link className="btn btn--gold" to={`/boss/${level.month - 1}`}>
              View Level {level.month - 1}
            </Link>
          )}
          <Link className="btn btn--secondary" to="/boss">
            All levels
          </Link>
        </div>
      </div>
    );
  }

  /** Demo only: a verified run of the preloaded final project clears Level 3. */
  const clearWithFinalBuild = () => {
    const evidence = link.trim() || finalProject.evidenceLink;
    const recorded = note.trim() || finalProject.note;
    setLink(evidence);
    setNote(recorded);
    setBuildCleared(true);
    submitBoss(level, evidence, recorded);
  };

  const submit = async () => {
    if (!/^https?:\/\/.+\..+/.test(link.trim())) {
      toast("Add a link to your submitted work (https://…)", "info");
      return;
    }
    setSubmitting(true);
    await learnerApi.submitWork(`${level.name} Boss Level`);
    submitBoss(level, link.trim(), note.trim());
    setSubmitting(false);
  };

  return (
    <div className="boss-level">
      <div className="crumbs">
        <Link to="/boss">Boss Mode</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">
          Level {level.month}: {level.name}
        </span>
      </div>

      <section className={`boss-banner ${result?.passed ? "is-cleared" : ""}`}>
        <span className="boss-banner__glyph" aria-hidden="true">
          <Swords size={120} />
        </span>
        <div className="boss-banner__copy">
          <span className="boss-banner__eyebrow">
            <Trophy size={14} /> Boss Level {level.month} · {level.name}
          </span>
          <h1>{level.title}</h1>
          <p className="boss-banner__tagline">{level.tagline}</p>
          <div className="boss-banner__chips">
            <span className="chip chip--navy">+{level.xp} XP</span>
            <span className="chip">
              <CalendarClock size={11} /> {level.daysLeft} days left
            </span>
            {result?.passed && (
              <span className="chip chip--mint">
                <Check size={11} /> Cleared {result.submittedAt}
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="boss-level__grid">
        <div className="boss-level__main">
          <section className="panel">
            <div className="panel__head">
              <h2>The challenge</h2>
              <span className="chip">{track.name}</span>
            </div>
            <p className="project-brief">{level.brief}</p>

            <div className="boss-problem">
              <h3>The problem you are solving</h3>
              <p>{level.problem}</p>
            </div>

            <div className="project-columns">
              <div>
                <h3>Objectives</h3>
                <ul className="bullet-list">
                  {level.objectives.map((objective) => (
                    <li key={objective}>{objective}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>Deliverables</h3>
                <ul className="requirement-list">
                  {level.requirements.map((requirement) => (
                    <li key={requirement}>
                      <CheckCircle2 size={15} aria-hidden="true" />
                      {requirement}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2>Assessment criteria</h2>
              <span className="chip">100 points</span>
            </div>
            <ul className="criteria">
              {level.criteria.map((criterion) => (
                <li key={criterion.label}>
                  <span>{criterion.label}</span>
                  <span className="criteria__bar">
                    <span style={{ width: `${criterion.weight}%` }} />
                  </span>
                  <strong>{criterion.weight}%</strong>
                </li>
              ))}
            </ul>
            <p className="side-copy">
              A pass needs 70 points or more, a submitted deliverable and a completed presentation.
            </p>
          </section>

          {isDemo && level.month === 3 && !result?.passed && (
            <FinalBossRunner project={finalProject} onCleared={clearWithFinalBuild} />
          )}

          {isDemo && level.month === 3 && (result?.passed || buildCleared) && (
            <section className="panel unlock-card" aria-live="polite">
              <Trophy size={24} aria-hidden="true" />
              <div>
                <strong>Final Boss Level complete — your final project is approved</strong>
                <p>
                  The build ran successfully, so Boss Level 3 is cleared and the reviewed capstone is
                  on your record. Graduation and the certificate are now open.
                </p>
              </div>
              <Link className="btn btn--gold" to="/graduation">
                Continue to graduation <ArrowRight size={15} />
              </Link>
            </section>
          )}

          <section className="panel">
            <div className="panel__head">
              <h2>Submission</h2>
              {result?.passed && (
                <span className="chip chip--mint">
                  <Check size={11} /> Received
                </span>
              )}
            </div>

            {result?.passed ? (
              <div className="submission__done">
                <CheckCircle2 size={20} aria-hidden="true" />
                <div>
                  <strong>Cleared on {result.submittedAt}</strong>
                  <p>{result.link}</p>
                  {result.note && <p>{result.note}</p>}
                </div>
                <Mascot size="sm" mood="celebrating" />
              </div>
            ) : (
              <>
                <label className="field">
                  <span>Link to your submitted work</span>
                  <input
                    value={link}
                    onChange={(event) => setLink(event.target.value)}
                    placeholder="https://github.com/your-name/boss-level-1"
                  />
                </label>
                <label className="field">
                  <span>Presentation or demo link (optional)</span>
                  <textarea
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    rows={3}
                    placeholder="Where can your facilitator find the walkthrough?"
                  />
                </label>
                <Button variant="gold" onClick={submit} disabled={submitting}>
                  {submitting ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                  {submitting ? "Submitting…" : "Submit Boss Level"}
                </Button>
              </>
            )}
          </section>
        </div>

        <aside className="boss-level__side">
          <section className="panel">
            <div className="panel__head">
              <h2>Month {level.month} gate</h2>
            </div>
            <ul className="check-list">
              <li className={assessment?.passed ? "is-met" : ""}>
                {assessment?.passed ? <Check size={14} /> : <Lock size={14} />}
                Week {level.month * 4} assessment
              </li>
              <li className={unlocked ? "is-met" : ""}>
                {unlocked ? <Check size={14} /> : <Lock size={14} />}
                Previous Boss Level
              </li>
            </ul>
            <p className="side-copy">
              {assessment?.passed
                ? "Both gates are open. Submit when your deliverable is ready."
                : "The month's assessment is the only remaining gate."}
            </p>
          </section>

          <section className="panel panel--tip">
            <h2>How this is different</h2>
            <p>
              Practice activities are small and repeatable. A Boss Level is one substantial piece of
              work, assessed against criteria and presented. Treat it like a client deadline.
            </p>
          </section>

          {level.month < 3 && (
            <section className="panel">
              <div className="panel__head">
                <h2>Next up</h2>
              </div>
              <p className="side-copy">
                Clearing this level unlocks Month {level.month + 1}: {track.months[level.month].name}.
              </p>
              <Link className="btn btn--soft btn--sm btn--block" to={`/boss/${level.month + 1}`}>
                Preview Level {level.month + 1} <ArrowRight size={14} />
              </Link>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
