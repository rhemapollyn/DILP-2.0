import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Lock,
  Sparkles,
} from "lucide-react";

import { Button, ProgressBar } from "../../components/common";
import { LessonBlocks } from "../../components/learning/LessonBlocks";
import { LessonTeach } from "../../components/learning/LessonTeach";
import { TryItYourself, tryItFlagKey } from "../../components/practice/TryItYourself";
import { Confetti } from "../../components/mascot/Confetti";
import { PuppyTutor } from "../../components/learner/PuppyTutor";
import { getLesson, getWeek, lessonsOfWeek } from "../../data/curriculum";
import { getTeachGuide } from "../../data/teaching";
import { activitiesForWeek } from "../../data/practice";
import { trackResources } from "../../data/resources";
import { useLearner } from "../../state/LearnerProvider";
import { useAuth } from "../../state/auth";

export default function LessonPage() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const [celebrating, setCelebrating] = useState(false);
  const { account } = useAuth();
  const practiceKey = tryItFlagKey(account?.id, lessonId ?? "");
  const [practicePassed, setPracticePassed] = useState(() => {
    try {
      return window.localStorage.getItem(practiceKey) === "passed";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      setPracticePassed(window.localStorage.getItem(practiceKey) === "passed");
    } catch {
      setPracticePassed(false);
    }
  }, [practiceKey]);
  const {
    trackId,
    track,
    weekState,
    lessonDone,
    completeLesson,
    toast,
    assessmentResult,
  } = useLearner();

  const lesson = getLesson(trackId, lessonId ?? "");
  const week = lesson ? getWeek(trackId, lesson.weekNumber) : undefined;

  if (!lesson || !week) {
    return (
      <div className="panel">
        <h1>Lesson not found</h1>
        <p className="page-lede">This lesson is not part of your current track.</p>
        <Link className="btn btn--soft" to="/learn">
          <ArrowLeft size={16} /> Back to Learning Centre
        </Link>
      </div>
    );
  }

  if (weekState(lesson.weekNumber) === "locked") {
    return (
      <div className="locked-page panel">
        <span className="locked-page__icon">
          <Lock size={26} />
        </span>
        <h1>This lesson is locked</h1>
        <p className="page-lede">
          Week {lesson.weekNumber} opens when you pass the week {lesson.weekNumber - 1} assessment.
        </p>
        <div className="locked-page__actions">
          <Button variant="gold" onClick={() => navigate(`/assessments/${lesson.weekNumber - 1}`)}>
            Take the assessment
          </Button>
          <Link className="btn btn--secondary" to="/learn">
            Back to Learning Centre
          </Link>
        </div>
      </div>
    );
  }

  const weekLessons = lessonsOfWeek(trackId, lesson.weekNumber);
  const position = weekLessons.findIndex((item) => item.id === lesson.id);
  const previous = position > 0 ? weekLessons[position - 1] : undefined;
  const next = position < weekLessons.length - 1 ? weekLessons[position + 1] : undefined;
  const done = lessonDone(lesson.id);
  const moduleItem = week.modules.find((item) => item.id === lesson.moduleId);
  const practice = activitiesForWeek(trackId, lesson.weekNumber);
  const assessment = assessmentResult(lesson.weekNumber);

  const finish = () => {
    if (!done) {
      completeLesson(lesson);
      setCelebrating(true);
      window.setTimeout(() => setCelebrating(false), 2800);
    }
    if (next) {
      navigate(`/learn/lesson/${next.id}`);
      return;
    }
    toast("That's the last lesson of the week — the assessment is ready", "info");
    navigate(`/learn/week/${lesson.weekNumber}`);
  };

  const progress = Math.round(((position + (done ? 1 : 0)) / weekLessons.length) * 100);

  return (
    <div className="lesson-page">
      <Confetti show={celebrating} />
      <div className="crumbs">
        <Link to="/learn">Learning Centre</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <Link to={`/learn/week/${lesson.weekNumber}`}>Week {lesson.weekNumber}</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">{lesson.title}</span>
      </div>

      <div className="lesson-layout">
        <article className="lesson-article">
          <div className="lesson-article__top">
            <div className="lesson-article__progress">
              <ProgressBar value={progress} label="Lesson progress" size="sm" tone="gold" />
              <span>
                Lesson {position + 1} of {weekLessons.length}
              </span>
            </div>
            <div className="lesson-article__chips">
              <span className="chip chip--blue">{moduleItem?.title}</span>
              <span className="chip">
                <Clock size={11} /> {lesson.minutes} min
              </span>
              <span className="chip chip--gold">+{lesson.xp} XP</span>
              {done && (
                <span className="chip chip--mint">
                  <Check size={11} /> Completed
                </span>
              )}
            </div>
            <h1>{lesson.title}</h1>
            <p className="lesson-article__objective">{lesson.objective}</p>
          </div>

          <LessonTeach guide={getTeachGuide(trackId, lesson, moduleItem?.title ?? lesson.title)} />

          <LessonBlocks lesson={lesson} />

          <TryItYourself
            key={lesson.id}
            lesson={lesson}
            trackId={trackId}
            alreadyPassed={done}
            onPassed={() => setPracticePassed(true)}
          />

          <footer className="lesson-foot">
            {previous ? (
              <Link className="btn btn--secondary btn--sm" to={`/learn/lesson/${previous.id}`}>
                <ArrowLeft size={15} /> Previous
              </Link>
            ) : (
              <span />
            )}

            <Button
              variant={done ? "secondary" : "gold"}
              onClick={finish}
              disabled={!done && !practicePassed}
              iconRight={<ArrowRight size={15} />}
            >
              {done
                ? next
                  ? "Next lesson"
                  : "Back to week"
                : practicePassed
                  ? "Mark complete & continue"
                  : "Complete the practice to continue"}
            </Button>
          </footer>

          {!done && !practicePassed && (
            <p className="lesson-gate">
              Finish the Try It Yourself task above to unlock this lesson. Your work is saved, so
              you can leave and come back.
            </p>
          )}
        </article>

        <aside className="lesson-side">
          <section className="panel lesson-coach">
            <PuppyTutor
              key={lesson.id}
              lesson={lesson}
              track={track}
              moduleTitle={moduleItem?.title}
              weekTheme={week.theme}
              resources={trackResources[trackId]}
            />
            <p className="side-copy">
              The puppy answers from this lesson&apos;s material and your track context. It will
              explain and hint, but never hand you assessment answers.
            </p>
          </section>

          <section className="panel lesson-outline">
            <div className="panel__head">
              <h2>Week {lesson.weekNumber}</h2>
              <span className="chip">{progress}%</span>
            </div>
            <p className="lesson-outline__theme">{week.theme}</p>
            <ul>
              {weekLessons.map((item) => {
                const isActive = item.id === lesson.id;
                const isDone = lessonDone(item.id);
                return (
                  <li key={item.id}>
                    <Link
                      className={`lesson-outline__row ${isActive ? "is-active" : ""} ${isDone ? "is-done" : ""}`}
                      to={`/learn/lesson/${item.id}`}
                    >
                      <span className="lesson-outline__marker">
                        {isDone ? <Check size={12} /> : null}
                      </span>
                      <span>{item.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2>Apply it</h2>
              <Sparkles size={16} aria-hidden="true" className="rail-card__icon" />
            </div>
            <p className="side-copy">
              Practice is where this becomes a skill. Start with this week&apos;s activity.
            </p>
            <ul className="side-links">
              {practice.map((activity) => (
                <li key={activity.id}>
                  <Link to={`/practice/${activity.id}`}>
                    <span>{activity.title}</span>
                    <em>{activity.minutes} min</em>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2>Go deeper</h2>
            </div>
            <ul className="resource-list">
              {trackResources[trackId].map((resource) => (
                <li key={resource.url}>
                  <a href={resource.url} target="_blank" rel="noreferrer">
                    <span>{resource.label}</span>
                    <em>{resource.note}</em>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2>Week {lesson.weekNumber} assessment</h2>
            </div>
            <p className="side-copy">
              {assessment?.passed
                ? `Passed with ${assessment.score}%. Next week is open.`
                : "80% or more unlocks next week. You can retry."}
            </p>
            <Link className="btn btn--soft btn--sm btn--block" to={`/assessments/${lesson.weekNumber}`}>
              <BookOpen size={15} /> {assessment?.passed ? "Review result" : "Open assessment"}
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
