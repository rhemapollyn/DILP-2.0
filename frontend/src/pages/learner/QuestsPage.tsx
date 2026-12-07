import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Clock, Flame, Gift, Sun, Target } from "lucide-react";

import { ProgressBar } from "../../components/common";
import { useLearner } from "../../state/LearnerProvider";

export default function QuestsPage() {
  const { questProgress } = useLearner();
  const daily = questProgress.filter((quest) => quest.scope === "daily");
  const weekly = questProgress.filter((quest) => quest.scope === "weekly");
  const done = questProgress.filter((quest) => quest.done).length;

  return (
    <div className="quests-page">
      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">Quests</p>
          <h1>Small actions, steady progress</h1>
          <p className="page-lede">
            Quests nudge the habits that actually move you forward. They reset on a schedule and
            never gate your learning — the weekly assessment is the only gate.
          </p>
        </div>
        <div className="page-head__actions">
          <span className="chip chip--mint">
            <CheckCircle2 size={11} /> {done}/{questProgress.length} complete
          </span>
        </div>
      </div>

      <section className="quest-board">
        <div className="quest-board__head">
          <span className="quest-board__icon">
            <Sun size={20} />
          </span>
          <div>
            <h2>Daily quests</h2>
            <p>Reset at midnight. Small enough to finish on a busy day.</p>
          </div>
          <span className="chip">
            <Clock size={11} /> Today
          </span>
        </div>

        <ul className="quest-rows">
          {daily.map((quest) => (
            <li key={quest.id} className={quest.done ? "is-done" : ""}>
              <span className="quest-rows__ic">
                {quest.done ? <CheckCircle2 size={18} /> : <Target size={18} />}
              </span>
              <div className="quest-rows__main">
                <div className="quest-rows__top">
                  <strong>{quest.label}</strong>
                  <em>
                    {quest.value}/{quest.target}
                  </em>
                </div>
                <ProgressBar
                  value={quest.value}
                  max={quest.target}
                  label={quest.label}
                  size="sm"
                  tone={quest.done ? "mint" : "blue"}
                />
              </div>
              <span className="chip chip--gold">
                <Gift size={11} /> +{quest.reward} XP
              </span>
              {quest.id === "daily-lesson" && (
                <Link className="text-link" to="/learn">
                  Start <ArrowRight size={13} />
                </Link>
              )}
              {quest.id === "daily-xp" && (
                <Link className="text-link" to="/practice">
                  Practise <ArrowRight size={13} />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="quest-board">
        <div className="quest-board__head">
          <span className="quest-board__icon quest-board__icon--blue">
            <Flame size={20} />
          </span>
          <div>
            <h2>Weekly quests</h2>
            <p>Reset on Monday. These track the work that counts toward your assessments.</p>
          </div>
          <span className="chip">This week</span>
        </div>

        <ul className="quest-rows">
          {weekly.map((quest) => (
            <li key={quest.id} className={quest.done ? "is-done" : ""}>
              <span className="quest-rows__ic">
                {quest.done ? <CheckCircle2 size={18} /> : <Target size={18} />}
              </span>
              <div className="quest-rows__main">
                <div className="quest-rows__top">
                  <strong>{quest.label}</strong>
                  <em>
                    {quest.value}/{quest.target}
                  </em>
                </div>
                <ProgressBar
                  value={quest.value}
                  max={quest.target}
                  label={quest.label}
                  size="sm"
                  tone={quest.done ? "mint" : "blue"}
                />
              </div>
              <span className="chip chip--gold">
                <Gift size={11} /> +{quest.reward} XP
              </span>
              {quest.id === "weekly-practice" && (
                <Link className="text-link" to="/practice">
                  Practise <ArrowRight size={13} />
                </Link>
              )}
              {quest.id === "weekly-assessment" && (
                <Link className="text-link" to="/assessments">
                  Assess <ArrowRight size={13} />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="panel quests-note">
        <h2>Why quests exist</h2>
        <p>
          The behaviour we want is boring and repeatable: read one lesson, submit one piece of
          practice, sit the assessment. Quests reward that pattern without turning learning into a
          slot machine — no streaks that punish rest, no purchasable XP.
        </p>
      </section>
    </div>
  );
}
