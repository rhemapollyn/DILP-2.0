import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, Clock, Lock, Play, Trophy } from "lucide-react";

import { Button, ProgressBar } from "../../components/common";
import { useLearner } from "../../state/LearnerProvider";

const months = [1, 2, 3];

const stateLabel: Record<string, string> = {
  done: "Passed",
  current: "In progress",
  open: "Open",
  locked: "Locked",
};

export default function LearnPage() {
  const navigate = useNavigate();
  const {
    weeks,
    track,
    currentMonth,
    currentWeek,
    weekState,
    weekCompletion,
    lessonDone,
    nextLesson,
    monthProgress,
    overallProgress,
    completedCount,
    totalLessons,
    bossResult,
    bossReady,
    bossUnlocked,
    toast,
  } = useLearner();
  const [month, setMonth] = useState(currentMonth);

  const monthWeeks = weeks.filter((week) => week.month === month);
  const monthName = track.months[month - 1];

  return (
    <div className="learn">
      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">Learning Centre</p>
          <h1>
            Month {month}: {monthName?.name}
          </h1>
          <p className="page-lede">
            {monthName?.subtitle}. Learn the idea, watch it built, then prove it in the Practice
            Centre before the weekly assessment.
          </p>
        </div>
        <div className="page-head__actions">
          <span className="chip chip--blue">
            Week {currentWeek} of 12
          </span>
          <Button
            onClick={() =>
              navigate(nextLesson ? `/learn/lesson/${nextLesson.id}` : `/assessments/${currentWeek}`)
            }
            iconRight={<Play size={15} fill="currentColor" />}
          >
            {nextLesson ? "Continue learning" : "Take assessment"}
          </Button>
        </div>
      </div>

      <section className="learn-banner">
        <div className="learn-banner__stat">
          <span>This month</span>
          <strong>{monthProgress}%</strong>
          <ProgressBar value={monthProgress} label="Month progress" size="sm" tone="gold" />
        </div>
        <div className="learn-banner__stat">
          <span>Whole programme</span>
          <strong>{overallProgress}%</strong>
          <ProgressBar value={overallProgress} label="Programme progress" size="sm" />
        </div>
        <div className="learn-banner__stat">
          <span>Lessons completed</span>
          <strong>
            {completedCount}
            <em>/{totalLessons}</em>
          </strong>
          <p>{track.workspace}</p>
        </div>
      </section>

      <div className="segmented" role="tablist" aria-label="Programme months">
        {months.map((value) => {
          const name = track.months[value - 1];
          const isActive = value === month;
          const locked = value > currentMonth;
          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`segmented__btn ${isActive ? "is-active" : ""} ${locked ? "is-locked" : ""}`}
              onClick={() => setMonth(value)}
            >
              <span>Month {value}</span>
              <strong>{name.name}</strong>
              {locked && <Lock size={13} aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <div className="week-grid">
        {monthWeeks.map((week) => {
          const state = weekState(week.number);
          const completion = weekCompletion(week.number);
          const lessons = week.modules.flatMap((moduleItem) => moduleItem.lessons);
          const done = lessons.filter((lesson) => lessonDone(lesson.id)).length;

          return (
            <article key={week.number} className={`week-card week-card--${state}`}>
              <div className="week-card__top">
                <span className="week-card__num">Week {week.number}</span>
                <span
                  className={`chip ${
                    state === "done"
                      ? "chip--mint"
                      : state === "current"
                        ? "chip--blue"
                        : state === "locked"
                          ? ""
                          : "chip--gold"
                  }`}
                >
                  {state === "locked" && <Lock size={11} />}
                  {stateLabel[state]}
                </span>
              </div>

              <h3>{week.theme}</h3>
              <p className="week-card__focus">{week.focus}</p>

              <ul className="week-card__modules">
                {week.modules.map((moduleItem) => (
                  <li key={moduleItem.id}>
                    <span className="week-card__dot" aria-hidden="true" />
                    {moduleItem.title}
                    <em>{moduleItem.minutes}m</em>
                  </li>
                ))}
              </ul>

              <div className="week-card__progress">
                <ProgressBar
                  value={completion}
                  label={`Week ${week.number} lessons completed`}
                  size="sm"
                  tone={state === "done" ? "mint" : "blue"}
                />
                <span>
                  {state === "done" ? "All lessons done" : `${completion}% of lessons`}
                </span>
              </div>

              <div className="week-card__foot">
                <span className="week-card__meta">
                  <Clock size={14} aria-hidden="true" />
                  {lessons.reduce((total, lesson) => total + lesson.minutes, 0)} min
                  <span className="week-card__sep" aria-hidden="true" />
                  <Check size={14} aria-hidden="true" />
                  {state === "done" ? lessons.length : done}/{lessons.length}
                </span>

                {state === "locked" ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => toast("Pass the previous week's assessment to unlock this week", "info")}
                  >
                    <Lock size={14} /> Locked
                  </Button>
                ) : (
                  <Link className="btn btn--sm" to={`/learn/week/${week.number}`}>
                    {state === "done" ? "Review" : state === "current" ? "Continue" : "Start"}
                    <ArrowRight size={14} />
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <section className="month-boss">
        <div className="month-boss__mark" aria-hidden="true">
          <Trophy size={22} />
        </div>
        <div className="month-boss__copy">
          <p className="eyebrow">Month {month} gate</p>
          <h2>Boss Level {month}: {monthName?.name}</h2>
          <p>
            The month&apos;s applied challenge lives here, inside the learning path. It opens once
            the week {month * 4} assessment is passed and must be cleared before the next month
            unlocks.
          </p>
        </div>
        <div className="month-boss__side">
          <span
            className={`chip ${
              bossResult(month)?.passed
                ? "chip--mint"
                : bossReady(month)
                  ? "chip--gold"
                  : ""
            }`}
          >
            {bossResult(month)?.passed
              ? "Cleared"
              : bossReady(month)
                ? "Ready to attempt"
                : `Pass week ${month * 4} first`}
          </span>
          <Link className="btn btn--gold btn--sm" to={`/boss/${month}`}>
            {bossResult(month)?.passed ? "Review Boss Level" : bossUnlocked(month) ? "Open Boss Level" : "View the brief"}
            <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      <section className="panel learn-footnote">
        <div>
          <h2>How a week works</h2>
          <p>
            Two modules, six lessons, one practice set and one assessment. The assessment is the
            gate: 80% or more unlocks the next week. You can retake it as many times as you need,
            and each attempt is recorded.
          </p>
        </div>
        <Link className="text-link" to="/practice">
          Open Practice Centre <ArrowRight size={15} />
        </Link>
      </section>
    </div>
  );
}
