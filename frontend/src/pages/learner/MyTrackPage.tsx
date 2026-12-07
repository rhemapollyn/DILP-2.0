import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Layers, Lock, Sparkles, Wrench } from "lucide-react";

import { ProgressBar } from "../../components/common";
import { useLearner } from "../../state/LearnerProvider";

export default function MyTrackPage() {
  const {
    track,
    weeks,
    currentMonth,
    currentWeek,
    weekState,
    weekCompletion,
    monthProgress,
    snapshot,
  } = useLearner();
  const [expanded, setExpanded] = useState<number | null>(currentWeek);

  return (
    <div className="my-track">
      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">My Track</p>
          <h1>{track.name}</h1>
          <p className="page-lede">{track.tagline} Twelve weeks, three months, one capstone.</p>
        </div>
        <div className="page-head__actions">
          <span className="chip chip--blue">
            <Layers size={11} /> Month {currentMonth}: {track.months[currentMonth - 1].name}
          </span>
          <Link className="btn btn--soft" to="/learn">
            Open Learning Centre <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      <section className="track-summary">
        <div className="track-summary__main">
          <span className={`track-summary__badge tone-${track.tone}`} aria-hidden="true">
            <Sparkles size={24} />
          </span>
          <div>
            <h2>{track.name}</h2>
            <p>{track.tagline}</p>
            <ul className="track-summary__skills">
              {track.skills.map((skill) => (
                <li key={skill} className="chip">
                  {skill}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="track-summary__meter">
          <strong>{monthProgress}%</strong>
          <span>of Month {currentMonth}</span>
          <ProgressBar value={monthProgress} label="Current month progress" tone="gold" size="sm" />
          <em>
            {snapshot.completedLessons.length} lessons · {snapshot.completedActivities.length} practice
          </em>
        </div>
        <div className="track-summary__workspace">
          <Wrench size={17} aria-hidden="true" />
          <div>
            <strong>Your workspace</strong>
            <p>{track.workspace}</p>
          </div>
        </div>
      </section>

      <h2 className="section-title">The three months</h2>
      <div className="month-grid">
        {track.months.map((month, index) => {
          const monthNumber = index + 1;
          const monthWeeks = weeks.filter((week) => week.month === monthNumber);
          const passed = monthWeeks.filter((week) => weekState(week.number) === "done").length;
          const locked = monthNumber > currentMonth;
          return (
            <article key={month.name} className={`month-card ${locked ? "is-locked" : ""}`}>
              <div className="month-card__top">
                <span>Month {monthNumber}</span>
                {locked ? <Lock size={15} /> : <span className="chip chip--mint">{passed}/4 weeks</span>}
              </div>
              <h3>{month.name}</h3>
              <p>{month.subtitle}</p>
              <ul className="month-card__weeks">
                {monthWeeks.map((week) => {
                  const state = weekState(week.number);
                  return (
                    <li key={week.number}>
                      <span className={`month-card__dot is-${state}`} aria-hidden="true">
                        {state === "done" && <Check size={10} />}
                      </span>
                      <span>Week {week.number}</span>
                      <em>{week.theme}</em>
                    </li>
                  );
                })}
              </ul>
              <ProgressBar
                value={weekCompletion(monthWeeks[0].number)}
                label={`Month ${monthNumber} progress`}
                size="sm"
                tone={passed === 4 ? "mint" : "blue"}
              />
            </article>
          );
        })}
      </div>

      <h2 className="section-title">Full curriculum</h2>
      <div className="curriculum">
        {weeks.map((week) => {
          const state = weekState(week.number);
          const open = expanded === week.number;
          return (
            <article key={week.number} className={`curriculum__row is-${state}`}>
              <button
                type="button"
                className="curriculum__head"
                aria-expanded={open}
                onClick={() => setExpanded(open ? null : week.number)}
              >
                <span className="curriculum__num">{week.number}</span>
                <span className="curriculum__title">
                  <strong>{week.theme}</strong>
                  <em>{week.focus}</em>
                </span>
                <span className="curriculum__state">
                  {state === "done" ? (
                    <span className="chip chip--mint">
                      <Check size={10} /> Passed
                    </span>
                  ) : state === "locked" ? (
                    <span className="chip">
                      <Lock size={10} /> Locked
                    </span>
                  ) : (
                    <span className="chip chip--blue">{state === "current" ? "Current" : "Open"}</span>
                  )}
                </span>
              </button>
              {open && (
                <div className="curriculum__body">
                  {week.modules.map((moduleItem) => (
                    <div key={moduleItem.id} className="curriculum__module">
                      <h4>{moduleItem.title}</h4>
                      <ul>
                        {moduleItem.lessons.map((lesson) => (
                          <li key={lesson.id}>
                            {state === "locked" ? (
                              <span>{lesson.title}</span>
                            ) : (
                              <Link to={`/learn/lesson/${lesson.id}`}>{lesson.title}</Link>
                            )}
                            <em>{lesson.minutes}m</em>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  {state !== "locked" && (
                    <Link className="btn btn--soft btn--sm" to={`/learn/week/${week.number}`}>
                      Open week {week.number} <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      <section className="panel track-lock">
        <Lock size={16} aria-hidden="true" />
        <p>
          You are enrolled on <strong>{track.name}</strong>. Track changes are handled by the
          programme team — ask your administrator if you need to move.
        </p>
      </section>
    </div>
  );
}
