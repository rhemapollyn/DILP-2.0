import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Eye,
  Lock,
  PlayCircle,
} from "lucide-react";

import { Button, ProgressBar } from "../../components/common";
import { getWeek } from "../../data/curriculum";
import { activitiesForWeek } from "../../data/practice";
import { getAssessment } from "../../data/assessments";
import { useLearner } from "../../state/LearnerProvider";

const kindIcon = {
  reading: BookOpen,
  demo: PlayCircle,
  check: ClipboardCheck,
};

export default function WeekPage() {
  const { weekNumber } = useParams();
  const navigate = useNavigate();
  const number = Number(weekNumber);
  const {
    trackId,
    track,
    weekState,
    weekCompletion,
    lessonDone,
    assessmentResult,
    currentWeek,
  } = useLearner();

  const week = getWeek(trackId, number);
  const state = week ? weekState(number) : "locked";

  if (!week) {
    return (
      <div className="panel">
        <h1>Week not found</h1>
        <p className="page-lede">That week is not part of the {track.name} curriculum.</p>
        <Link className="btn btn--soft" to="/learn">
          <ArrowLeft size={16} /> Back to Learning Centre
        </Link>
      </div>
    );
  }

  if (state === "locked") {
    return (
      <div className="locked-page panel">
        <span className="locked-page__icon">
          <Lock size={26} />
        </span>
        <p className="eyebrow">Week {number}</p>
        <h1>{week.theme} is locked</h1>
        <p className="page-lede">
          Pass the week {number - 1} assessment to unlock this week. The lessons stay here — you
          just cannot open them yet.
        </p>
        <div className="locked-page__actions">
          <Button variant="gold" onClick={() => navigate(`/assessments/${number - 1}`)}>
            Go to week {number - 1} assessment
          </Button>
          <Link className="btn btn--secondary" to="/learn">
            Back to Learning Centre
          </Link>
        </div>
      </div>
    );
  }

  const lessons = week.modules.flatMap((moduleItem) => moduleItem.lessons);
  const done = lessons.filter((lesson) => lessonDone(lesson.id)).length;
  const activities = activitiesForWeek(trackId, number);
  const assessment = getAssessment(trackId, number);
  const result = assessmentResult(number);
  const completion = weekCompletion(number);

  return (
    <div className="week-page">
      <div className="crumbs">
        <Link to="/learn">Learning Centre</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span>Month {week.month}</span>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">Week {number}</span>
      </div>

      <div className="week-hero">
        <div className="week-hero__main">
          <span className="chip chip--blue">
            Week {number} of 12 &middot; Month {week.month}: {track.months[week.month - 1].name}
          </span>
          <h1>{week.theme}</h1>
          <p>{week.focus}</p>
          <div className="week-hero__progress">
            <ProgressBar value={completion} label="Week completion" tone={state === "done" ? "mint" : "blue"} />
            <span>
              {done}/{lessons.length} lessons &middot; {completion}%
            </span>
          </div>
        </div>
        <div className="week-hero__actions">
          <Button
            variant="gold"
            onClick={() =>
              navigate(`/learn/lesson/${lessons.find((lesson) => !lessonDone(lesson.id))?.id ?? lessons[0].id}`)
            }
          >
            {done === lessons.length ? "Review lessons" : "Continue week"}
          </Button>
          <span className="week-hero__meta">
            <Clock size={14} aria-hidden="true" />
            {lessons.reduce((total, lesson) => total + lesson.minutes, 0)} minutes
          </span>
        </div>
      </div>

      <div className="split">
        <div className="split__main">
          <h2 className="section-title">Modules</h2>
          {week.modules.map((moduleItem) => {
            const moduleDone = moduleItem.lessons.every((lesson) => lessonDone(lesson.id));
            return (
              <section key={moduleItem.id} className="module-card">
                <header className="module-card__head">
                  <span className="module-card__num">{moduleItem.index}</span>
                  <div>
                    <h3>{moduleItem.title}</h3>
                    <p>{moduleItem.summary}</p>
                  </div>
                  <span className={`chip ${moduleDone ? "chip--mint" : ""}`}>
                    {moduleDone ? "Done" : `${moduleItem.minutes}m`}
                  </span>
                </header>

                <ul className="lesson-rows">
                  {moduleItem.lessons.map((lesson) => {
                    const Icon = kindIcon[lesson.kind];
                    const isDone = lessonDone(lesson.id);
                    return (
                      <li key={lesson.id}>
                        <Link className="lesson-row" to={`/learn/lesson/${lesson.id}`}>
                          <span className={`lesson-row__ic lesson-row__ic--${lesson.kind}`}>
                            <Icon size={17} />
                          </span>
                          <span className="lesson-row__copy">
                            <strong>{lesson.title}</strong>
                            <em>
                              {lesson.kind === "reading"
                                ? "Reading"
                                : lesson.kind === "demo"
                                  ? "Walkthrough"
                                  : "Knowledge check"}
                              {" · "}
                              {lesson.minutes} min · {lesson.xp} XP
                            </em>
                          </span>
                          {isDone ? (
                            <span className="lesson-row__done">
                              <Check size={16} />
                            </span>
                          ) : (
                            <span className="lesson-row__go">
                              <ArrowRight size={15} />
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                <footer className="module-card__foot">
                  <span>Practice this module</span>
                  {moduleItem.practiceIds.map((id) => {
                    const activity = activities.find((item) => item.id === id);
                    if (!activity) return null;
                    return (
                      <Link key={id} className="chip chip--gold" to={`/practice/${id}`}>
                        {activity.title}
                      </Link>
                    );
                  })}
                </footer>
              </section>
            );
          })}
        </div>

        <aside className="split__side">
          <section className="panel">
            <div className="panel__head">
              <h2>Week {number} assessment</h2>
              {result?.passed ? <span className="chip chip--mint">Passed</span> : <span className="chip">70% to pass</span>}
            </div>
            <p className="side-copy">
              {result
                ? `Best score ${result.score}% across ${result.attempts} attempt${result.attempts > 1 ? "s" : ""}.`
                : `${assessment.questions.length} questions plus one practical task. Passing unlocks week ${number + 1}.`}
            </p>
            <Button
              block
              variant={result?.passed ? "secondary" : "primary"}
              className="side-action"
              onClick={() => navigate(`/assessments/${number}`)}
              iconRight={<ArrowRight size={15} />}
            >
              {result?.passed ? "Review result" : "Open assessment"}
            </Button>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2>Practice Centre</h2>
              <Link className="text-link" to="/practice">
                All
              </Link>
            </div>
            <ul className="side-links">
              {activities.map((activity) => (
                <li key={activity.id}>
                  <Link to={`/practice/${activity.id}`}>
                    <span>{activity.title}</span>
                    <em>{activity.kind === "quiz" ? "Quiz" : activity.kind === "code" ? "Code" : "Task"}</em>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {number < 12 && (
            <section className={`panel unlock-note ${weekState(number + 1) !== "locked" ? "is-open" : ""}`}>
              <span className="unlock-note__icon">
                {weekState(number + 1) !== "locked" ? <Check size={18} /> : <Lock size={18} />}
              </span>
              <div>
                <h3>Week {number + 1} is {weekState(number + 1) !== "locked" ? "open" : "locked"}</h3>
                <p>
                  {weekState(number + 1) !== "locked"
                    ? "You can start the next week now."
                    : `Pass the week ${number} assessment to unlock it.`}
                </p>
              </div>
            </section>
          )}

          {currentWeek !== number && state !== "done" && (
            <p className="side-hint">
              <Eye size={14} /> You are reviewing an earlier week.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
