import { Link } from "react-router-dom";
import { ArrowRight, Check, ClipboardCheck, Clock, Info, Lock, RotateCcw } from "lucide-react";

import { ProgressBar } from "../../components/common";
import { getAssessment } from "../../data/assessments";
import { useLearner } from "../../state/LearnerProvider";

export default function AssessmentsPage() {
  const {
    trackId,
    track,
    weeks,
    weekState,
    currentWeek,
    assessmentResult,
  } = useLearner();

  const passed = weeks.filter((week) => assessmentResult(week.number)?.passed).length;
  const attempted = weeks.filter((week) => assessmentResult(week.number)).length;

  return (
    <div className="assessments">
      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">Assessments</p>
          <h1>Prove the week, unlock the next</h1>
          <p className="page-lede">
            Every assessment is three knowledge questions plus one practical task. Score 70% or more
            and the next week opens immediately. Retakes are always allowed.
          </p>
        </div>
        <div className="page-head__actions">
          <span className="chip chip--mint">
            <Check size={11} /> {passed} passed
          </span>
          <span className="chip">{attempted} attempted</span>
        </div>
      </div>

      <section className="assess-summary">
        <div className="assess-summary__ring">
          <span style={{ width: `${(passed / 12) * 100}%` }} />
        </div>
        <div className="assess-summary__copy">
          <strong>
            {passed} of 12 assessments passed
          </strong>
          <p>
            Passing all four weeks of a month opens that month&apos;s Boss Level. Next up: week{" "}
            {currentWeek}.
          </p>
        </div>
        <Link className="btn btn--gold btn--sm" to={`/assessments/${currentWeek}`}>
          Go to week {currentWeek} <ArrowRight size={14} />
        </Link>
      </section>

      <div className="assess-list">
        {weeks.map((week) => {
          const state = weekState(week.number);
          const result = assessmentResult(week.number);
          const assessment = getAssessment(trackId, week.number);
          const locked = state === "locked";

          return (
            <article key={week.number} className={`assess-row ${locked ? "is-locked" : ""}`}>
              <div className="assess-row__num">
                <span>Week</span>
                <strong>{week.number}</strong>
              </div>

              <div className="assess-row__main">
                <div className="assess-row__title">
                  <h3>{week.theme}</h3>
                  {result?.passed ? (
                    <span className="chip chip--mint">
                      <Check size={11} /> Passed {result.score}%
                    </span>
                  ) : locked ? (
                    <span className="chip">
                      <Lock size={11} /> Locked
                    </span>
                  ) : result ? (
                    <span className="chip chip--peach">Retry needed · {result.score}%</span>
                  ) : (
                    <span className="chip chip--blue">Ready</span>
                  )}
                </div>
                <p>
                  {track.months[week.month - 1].name} · {assessment.questions.length} questions + 1
                  practical task · {assessment.minutes} min
                </p>
                <div className="assess-row__bar">
                  <ProgressBar
                    value={result?.score ?? 0}
                    label={`Week ${week.number} score`}
                    size="sm"
                    tone={result?.passed ? "mint" : "blue"}
                  />
                  <span>{result ? `${result.score}%` : "Not attempted"}</span>
                </div>
              </div>

              <div className="assess-row__action">
                {locked ? (
                  <span className="assess-row__locked">
                    <Lock size={15} /> Pass week {week.number - 1}
                  </span>
                ) : (
                  <Link
                    className={`btn btn--sm ${result?.passed ? "btn--secondary" : ""}`}
                    to={`/assessments/${week.number}`}
                  >
                    {result?.passed ? (
                      <>
                        <RotateCcw size={14} /> Review
                      </>
                    ) : (
                      <>
                        <ClipboardCheck size={14} /> {result ? "Retry" : "Start"}
                      </>
                    )}
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <section className="panel assess-note">
        <Info size={18} aria-hidden="true" />
        <p>
          <strong>Not a pass?</strong> You get the correct answers and an explanation for every
          question, plus a note on which lessons to revisit. Nothing is lost and there is no penalty
          for retrying. The practical task needs at least a sentence of reasoning, not just a link.
        </p>
        <span className="assess-note__time">
          <Clock size={14} /> ~{getAssessment(trackId, currentWeek).minutes} min
        </span>
      </section>
    </div>
  );
}
