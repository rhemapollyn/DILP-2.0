import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lightbulb,
  Lock,
  Target,
} from "lucide-react";

import { Button } from "../../components/common";
import { ActivityRunner } from "../../components/practice/ActivityRunner";
import { getActivities, getActivity } from "../../data/practice";
import { getWeek } from "../../data/curriculum";
import { useLearner } from "../../state/LearnerProvider";

export default function PracticeActivityPage() {
  const { activityId } = useParams();
  const navigate = useNavigate();
  const {
    trackId,
    track,
    weekState,
    activityDone,
    completeActivity,
    itemUses,
    useItem,
    toast,
  } = useLearner();
  const [justCompleted, setJustCompleted] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const hintTokens = itemUses("hint-token");

  const activity = getActivity(trackId, activityId ?? "");
  const activities = getActivities(trackId);
  const index = activity ? activities.findIndex((item) => item.id === activity.id) : -1;
  const next = index >= 0 ? activities[index + 1] : undefined;

  if (!activity) {
    return (
      <div className="panel">
        <h1>Activity not found</h1>
        <p className="page-lede">This activity is not part of the {track.name} track.</p>
        <Link className="btn btn--soft" to="/practice">
          <ArrowLeft size={16} /> Back to Practice Centre
        </Link>
      </div>
    );
  }

  if (weekState(activity.weekNumber) === "locked") {
    return (
      <div className="locked-page panel">
        <span className="locked-page__icon">
          <Lock size={26} />
        </span>
        <p className="eyebrow">Week {activity.weekNumber}</p>
        <h1>This activity is locked</h1>
        <p className="page-lede">
          Practice opens with its week. Pass the week {activity.weekNumber - 1} assessment first.
        </p>
        <div className="locked-page__actions">
          <Link className="btn btn--secondary" to="/practice">
            Back to Practice Centre
          </Link>
        </div>
      </div>
    );
  }

  const week = getWeek(trackId, activity.weekNumber);
  const alreadyDone = activityDone(activity.id);
  const showSuccess = alreadyDone || justCompleted;

  return (
    <div className="practice-activity">
      <div className="crumbs">
        <Link to="/practice">Practice Centre</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span>Week {activity.weekNumber}</span>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">{activity.title}</span>
      </div>

      <div className="practice-head">
        <div>
          <span className="chip chip--gold">
            Week {activity.weekNumber} · {week?.theme}
          </span>
          <h1>{activity.title}</h1>
          <p>{activity.summary}</p>
        </div>
        <div className="practice-head__meta">
          <span>
            <Clock size={14} /> {activity.minutes} min
          </span>
          <span>+{activity.xp} XP</span>
        </div>
      </div>

      {showSuccess && (
        <div className="success-banner">
          <span className="success-banner__ic">
            <CheckCircle2 size={22} />
          </span>
          <div>
            <strong>Submitted — nice work.</strong>
            <p>
              Your facilitator can now review this. You can reopen and resubmit at any time; XP is
              only awarded once.
            </p>
          </div>
          <div className="success-banner__actions">
            {next && (
              <Button size="sm" variant="gold" onClick={() => navigate(`/practice/${next.id}`)}>
                Next activity <ArrowRight size={14} />
              </Button>
            )}
            <Link className="btn btn--soft btn--sm" to="/practice">
              Practice Centre
            </Link>
          </div>
        </div>
      )}

      <div className="practice-layout">
        <section className="panel panel--runner">
          <div className="panel__head">
            <h2>Your task</h2>
            <span className={`chip ${showSuccess ? "chip--mint" : ""}`}>
              {showSuccess ? "Submitted" : "In progress"}
            </span>
          </div>
          <p className="runner-brief">{activity.brief}</p>
          <ActivityRunner
            key={activity.id}
            activity={activity}
            onComplete={() => {
              if (!alreadyDone) completeActivity(activity);
              setJustCompleted(true);
            }}
          />
        </section>

        <aside className="practice-side">
          <section className="panel">
            <div className="panel__head">
              <h2>Requirements</h2>
              <Target size={16} aria-hidden="true" className="rail-card__icon" />
            </div>
            <ul className="requirement-list">
              {activity.requirements.map((requirement) => (
                <li key={requirement}>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  {requirement}
                </li>
              ))}
            </ul>
          </section>

          <section className="panel panel--tip">
            <Lightbulb size={18} aria-hidden="true" />
            <div>
              <h3>Stuck? Use a hint token</h3>
              {hintShown ? (
                <p className="hint-token__text">
                  {activity.code?.hint ??
                    `Reread the requirements one at a time, then compare them with what you have produced. Start with: “${activity.requirements[0]}”.`}
                </p>
              ) : (
                <p>
                  A hint points at the next step without revealing the answer. You have{" "}
                  <strong>{hintTokens}</strong> token{hintTokens === 1 ? "" : "s"}.
                </p>
              )}
              <Button
                variant="soft"
                size="sm"
                disabled={hintShown || hintTokens <= 0}
                onClick={() => {
                  if (useItem("hint-token")) {
                    setHintShown(true);
                    toast("Hint token used", "info");
                  }
                }}
              >
                <Lightbulb size={13} /> {hintShown ? "Hint shown" : hintTokens > 0 ? "Use a hint" : "No tokens"}
              </Button>
              {hintTokens <= 0 && !hintShown && (
                <Link className="text-link" to="/store">
                  Buy hint tokens in the store
                </Link>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2>Also this week</h2>
            </div>
            <ul className="side-links">
              {activities
                .filter((item) => item.weekNumber === activity.weekNumber && item.id !== activity.id)
                .map((item) => (
                  <li key={item.id}>
                    <Link to={`/practice/${item.id}`}>
                      <span>{item.title}</span>
                      <em>{item.minutes} min</em>
                    </Link>
                  </li>
                ))}
            </ul>
            <Link className="btn btn--soft btn--sm btn--block" to={`/learn/week/${activity.weekNumber}`}>
              Back to week {activity.weekNumber}
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
