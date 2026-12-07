import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Code2, FileText, ListOrdered, Lock, Send, Table2, Timer } from "lucide-react";

import type { Activity } from "../../types/learner";
import { getActivities } from "../../data/practice";
import { useLearner } from "../../state/LearnerProvider";

const kindMeta: Record<
  Activity["kind"],
  { label: string; icon: typeof Code2; tone: string }
> = {
  quiz: { label: "Quiz", icon: Check, tone: "blue" },
  code: { label: "Code task", icon: Code2, tone: "peach" },
  sql: { label: "SQL task", icon: Table2, tone: "blue" },
  grid: { label: "Spreadsheet", icon: Table2, tone: "mint" },
  order: { label: "Sequencing", icon: ListOrdered, tone: "yellow" },
  written: { label: "Written", icon: FileText, tone: "peach" },
  deliverable: { label: "Submission", icon: Send, tone: "mint" },
};

type Filter = "all" | "todo" | "done";

export default function PracticePage() {
  const { trackId, weekState, activityDone, currentWeek, toast, track } = useLearner();
  const [filter, setFilter] = useState<Filter>("all");
  const activities = getActivities(trackId);

  const filtered = activities.filter((activity) => {
    if (filter === "todo") return !activityDone(activity.id);
    if (filter === "done") return activityDone(activity.id);
    return true;
  });

  const byWeek = filtered.reduce<Record<number, Activity[]>>((groups, activity) => {
    groups[activity.weekNumber] = [...(groups[activity.weekNumber] ?? []), activity];
    return groups;
  }, {});

  const doneCount = activities.filter((activity) => activityDone(activity.id)).length;

  return (
    <div className="practice">
      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">Practice Centre</p>
          <h1>Turn the lessons into skill</h1>
          <p className="page-lede">
            Every set is built for the {track.name} track. Submit code, sheets, links or written
            reasoning — the checks tell you whether it meets the brief before your facilitator does.
          </p>
        </div>
        <div className="page-head__actions">
          <span className="chip chip--mint">
            {doneCount}/{activities.length} submitted
          </span>
          <span className="chip">Week {currentWeek}</span>
        </div>
      </div>

      <div className="filter-row">
        {(["all", "todo", "done"] as Filter[]).map((value) => (
          <button
            key={value}
            type="button"
            className={filter === value ? "filter is-active" : "filter"}
            onClick={() => setFilter(value)}
          >
            {value === "all" ? "All activities" : value === "todo" ? "To do" : "Submitted"}
          </button>
        ))}
      </div>

      {Object.keys(byWeek).length === 0 && (
        <div className="empty-state">Nothing here yet — switch the filter or submit a task.</div>
      )}

      {Object.entries(byWeek).map(([week, items]) => {
        const weekNumber = Number(week);
        const locked = weekState(weekNumber) === "locked";
        return (
          <section key={week} className="practice-week">
            <header className="practice-week__head">
              <h2>Week {weekNumber}</h2>
              <span className="practice-week__meta">
                {items.length} activit{items.length === 1 ? "y" : "ies"}
                {locked && (
                  <>
                    <span aria-hidden="true">·</span>
                    <Lock size={12} aria-hidden="true" /> locked
                  </>
                )}
              </span>
            </header>

            <div className="activity-grid">
              {items.map((activity) => {
                const meta = kindMeta[activity.kind];
                const Icon = meta.icon;
                const isDone = activityDone(activity.id);
                return (
                  <article
                    key={activity.id}
                    className={`activity-card ${isDone ? "is-done" : ""} ${locked ? "is-locked" : ""}`}
                  >
                    <div className="activity-card__top">
                      <span className={`activity-card__ic tone-${meta.tone}`}>
                        <Icon size={18} />
                      </span>
                      <span className="chip">{meta.label}</span>
                      {isDone && (
                        <span className="chip chip--mint">
                          <Check size={11} /> Submitted
                        </span>
                      )}
                    </div>
                    <h3>{activity.title}</h3>
                    <p>{activity.summary}</p>
                    <div className="activity-card__meta">
                      <span>
                        <Timer size={13} /> {activity.minutes} min
                      </span>
                      <span>+{activity.xp} XP</span>
                      <span>{activity.requirements.length} requirements</span>
                    </div>
                    {locked ? (
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm btn--block"
                        onClick={() => toast(`Week ${weekNumber} is locked — pass the previous assessment`, "info")}
                      >
                        <Lock size={14} /> Locked
                      </button>
                    ) : (
                      <Link className="btn btn--sm btn--block" to={`/practice/${activity.id}`}>
                        {isDone ? "Open again" : "Start activity"}
                        <ArrowRight size={14} />
                      </Link>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
