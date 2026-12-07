import { Link } from "react-router-dom";
import { ArrowRight, Check, Clock, Flame, Lock, Swords, Trophy } from "lucide-react";

import { getBossLevels } from "../../data/boss";
import { getProjects } from "../../data/projects";
import { useLearner } from "../../state/LearnerProvider";

export default function BossPage() {
  const { trackId, track, bossResult, bossUnlocked, bossReady, assessmentResult } = useLearner();
  const levels = getBossLevels(trackId);
  const capstone = getProjects(trackId)[2];
  const cleared = levels.filter((level) => bossResult(level.month)?.passed).length;

  return (
    <div className="boss-page">
      <section className="boss-hero">
        <span className="boss-hero__glyph" aria-hidden="true">
          <Swords size={150} />
        </span>
        <div className="boss-hero__copy">
          <span className="boss-hero__eyebrow">
            <Flame size={14} /> Boss Mode
          </span>
          <h1>One month. One challenge. Three levels.</h1>
          <p>
            Boss Levels are substantial practical projects, not quizzes. Clear one and the next
            month of learning unlocks. Each is assessed against published criteria and presented to
            your facilitator.
          </p>
          <div className="boss-hero__stats">
            <span>
              <strong>{cleared}/3</strong> cleared
            </span>
            <span>
              <strong>{track.shortName}</strong> track
            </span>
            <span>
              <strong>{track.months[0].name}</strong> active
            </span>
          </div>
        </div>
      </section>

      <div className="boss-levels">
        {levels.map((level) => {
          const result = bossResult(level.month);
          const ready = bossReady(level.month);
          const unlocked = bossUnlocked(level.month);
          const state = result?.passed ? "cleared" : !unlocked ? "locked" : ready ? "ready" : "locked";

          return (
            <article key={level.month} className={`boss-card boss-card--${state}`}>
              <div className="boss-card__badge">
                <span>Level {level.month}</span>
                <strong>{level.name}</strong>
              </div>

              <div className="boss-card__body">
                <div className="boss-card__chips">
                  {result?.passed ? (
                    <span className="chip chip--mint">
                      <Check size={11} /> Cleared
                    </span>
                  ) : state === "ready" ? (
                    <span className="chip chip--gold">Unlocked</span>
                  ) : (
                    <span className="chip">
                      <Lock size={11} /> Locked
                    </span>
                  )}
                  <span className="chip">+{level.xp} XP</span>
                </div>

                <h2>{level.title}</h2>
                <p className="boss-card__tagline">{level.tagline}</p>
                <p className="boss-card__brief">{level.brief}</p>

                <ul className="boss-card__facts">
                  <li>
                    <Clock size={14} /> {level.daysLeft} days left
                  </li>
                  <li>
                    <Trophy size={14} /> {level.requirements.length} deliverables
                  </li>
                  <li>
                    <Swords size={14} /> Presentation required
                  </li>
                </ul>

                {state === "cleared" ? (
                  <Link className="btn btn--secondary btn--sm btn--block" to={`/boss/${level.month}`}>
                    Review submission <ArrowRight size={14} />
                  </Link>
                ) : state === "ready" ? (
                  <Link className="btn btn--gold btn--sm btn--block" to={`/boss/${level.month}`}>
                    Open the brief <ArrowRight size={14} />
                  </Link>
                ) : (
                  <Link
                    className="btn btn--secondary btn--sm btn--block"
                    to={unlocked ? `/assessments/${level.month * 4}` : `/boss/${level.month}`}
                  >
                    <Lock size={14} />
                    {unlocked
                      ? `Pass the Month ${level.month} assessment`
                      : `Clear Level ${level.month - 1} first`}
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <section className="boss-capstone">
        <div>
          <span className="chip chip--navy">Graduation project</span>
          <h2>{capstone.title}</h2>
          <p>
            Boss Levels test one month. The capstone tests the whole programme: a substantial
            product, presented and defended. It lives in the Project Centre and is the certification
            gate.
          </p>
        </div>
        <Link className="btn btn--gold btn--sm" to={`/projects/${capstone.id}`}>
          Open capstone <ArrowRight size={14} />
        </Link>
      </section>

      <section className="panel boss-rules">
        <h2>What changes when Boss Mode opens</h2>
        <ul className="bullet-list">
          <li>The brief is fixed for everyone on the track — no partial credit for a draft.</li>
          <li>
            Assessment uses the published criteria: {levels[0].criteria.map((item) => item.label.toLowerCase()).join(", ")}.
          </li>
          <li>Presentation or demonstration is required, live or recorded.</li>
          <li>Clearing the level unlocks the next month's lessons immediately.</li>
        </ul>
        {assessmentResult(4) && !assessmentResult(4)?.passed && (
          <p className="boss-rules__note">
            Month 1 assessment is not passed yet — that is the only thing standing between you and
            the first Boss Level.
          </p>
        )}
      </section>
    </div>
  );
}
