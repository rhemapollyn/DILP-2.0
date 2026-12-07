import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Lock,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";

import { Button } from "../../components/common";
import { Mascot } from "../../components/mascot/Mascot";
import { getAssessment } from "../../data/assessments";
import { getWeek } from "../../data/curriculum";
import { useLearner } from "../../state/LearnerProvider";

export default function AssessmentRunnerPage() {
  const { weekNumber } = useParams();
  const navigate = useNavigate();
  const number = Number(weekNumber);
  const {
    trackId,
    track,
    weekState,
    assessmentResult,
    submitAssessment,
    currentWeek,
  } = useLearner();

  const assessment = getAssessment(trackId, number);
  const week = getWeek(trackId, number);
  const existing = assessmentResult(number);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [practical, setPractical] = useState(existing?.practical ?? "");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [retaking, setRetaking] = useState(false);

  if (!week || !Number.isFinite(number)) {
    return (
      <div className="panel">
        <h1>Assessment not found</h1>
        <Link className="btn btn--soft" to="/assessments">
          <ArrowLeft size={16} /> Back to assessments
        </Link>
      </div>
    );
  }

  if (weekState(number) === "locked") {
    return (
      <div className="locked-page panel">
        <span className="locked-page__icon">
          <Lock size={26} />
        </span>
        <h1>Week {number} is locked</h1>
        <p className="page-lede">
          Pass the week {number - 1} assessment to unlock this week&apos;s assessment.
        </p>
        <div className="locked-page__actions">
          <Button variant="gold" onClick={() => navigate(`/assessments/${number - 1}`)}>
            Go to week {number - 1}
          </Button>
          <Link className="btn btn--secondary" to="/assessments">
            All assessments
          </Link>
        </div>
      </div>
    );
  }

  const answeredCount = assessment.questions.filter(
    (question) => answers[question.id] !== undefined,
  ).length;
  const allAnswered = answeredCount === assessment.questions.length;
  const practicalReady = practical.trim().length >= 30;

  const submit = () => {
    if (!allAnswered) {
      setError("Answer every knowledge question before submitting.");
      return;
    }
    if (!practicalReady) {
      setError("Add at least a sentence of reasoning to the practical task (30 characters).");
      return;
    }
    setError("");
    const correct = assessment.questions.filter(
      (question) => answers[question.id] === question.answer,
    ).length;
    submitAssessment(assessment, correct, practical);
    setSubmitted(true);
    setRetaking(false);
  };

  const result = assessmentResult(number);
  const showResult = submitted || (existing && !retaking);

  const startRetake = () => {
    setAnswers({});
    setPractical(existing?.practical ?? "");
    setSubmitted(false);
    setRetaking(true);
    setError("");
  };

  return (
    <div className="assessment-runner">
      <div className="crumbs">
        <Link to="/assessments">Assessments</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <Link to={`/learn/week/${number}`}>Week {number}</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">Assessment</span>
      </div>

      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">
            Week {number} · Month {week.month}: {track.months[week.month - 1].name}
          </p>
          <h1>{assessment.title}</h1>
          <p className="page-lede">
            {assessment.questions.length} knowledge questions and one practical task. Pass mark{" "}
            {assessment.passMark}%. {week.theme} — {week.focus}
          </p>
        </div>
        <div className="page-head__actions">
          <span className="chip chip--gold">+{assessment.xp} XP</span>
          <span className="chip">Retakes allowed</span>
        </div>
      </div>

      {showResult && result ? (
        <section className={`result ${result.passed ? "is-pass" : "is-fail"}`}>
          <div className="result__score">
            <span className="result__ring">{result.score}%</span>
            <em>Pass mark {assessment.passMark}%</em>
          </div>
          <div className="result__copy">
            <span className={`chip ${result.passed ? "chip--mint" : "chip--peach"}`}>
              {result.passed ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
              {result.passed ? "Passed" : "Not a pass yet"}
            </span>
            <div className="result__coach">
              <Mascot size="xs" mood={result.passed ? "celebrating" : "thinking"} />
              <span>
                {result.passed
                  ? "That is a real pass. Articulate what you did and why."
                  : "Read the explanation for the one that surprised you."}
              </span>
            </div>
            <h2>
              {result.passed
                ? `Week ${number} cleared — week ${Math.min(number + 1, 12)} is open`
                : "Close. Read the feedback and go again."}
            </h2>
            <p>
              {result.passed
                ? number === 4
                  ? "That is all four weeks of Month 1. Your Boss Level is now available."
                  : `Attempt ${result.attempts} · submitted ${result.submittedAt}. Keep the momentum.`
                : `You scored ${result.score}% and needed ${assessment.passMark}%. Review the explanations below, then retake when ready.`}
            </p>
            <div className="result__actions">
              {result.passed ? (
                <>
                  <Link className="btn btn--gold btn--sm" to={number === 4 ? "/boss" : `/learn/week/${number + 1}`}>
                    {number === 4 ? "Open Boss Mode" : `Start week ${number + 1}`} <ArrowRight size={14} />
                  </Link>
                  <button type="button" className="btn btn--secondary btn--sm" onClick={startRetake}>
                    <RotateCcw size={14} /> Retake for a better score
                  </button>
                </>
              ) : (
                <>
                  <Button variant="gold" size="sm" onClick={startRetake}>
                    <RotateCcw size={14} /> Retry the assessment
                  </Button>
                  <Link className="btn btn--secondary btn--sm" to={`/learn/week/${number}`}>
                    Revisit week {number}
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {!showResult && (
        <div className="assessment-layout">
          <div className="assessment-questions">
            <div className="assessment-progress">
              <div>
                <strong>Knowledge questions</strong>
                <span>
                  {answeredCount} of {assessment.questions.length} answered
                </span>
              </div>
              <div className="assessment-progress__dots">
                {assessment.questions.map((question, index) => (
                  <span
                    key={question.id}
                    className={answers[question.id] !== undefined ? "is-done" : ""}
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                ))}
              </div>
            </div>

            {assessment.questions.map((question, questionIndex) => (
              <section key={question.id} className="runner-question">
                <h3>
                  <span>{questionIndex + 1}</span>
                  {question.prompt}
                </h3>
                <div className="runner-options" role="radiogroup" aria-label={`Question ${questionIndex + 1}`}>
                  {question.options.map((option, index) => {
                    const selected = answers[question.id] === index;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={selected ? "runner-option is-selected" : "runner-option"}
                        onClick={() => {
                          setAnswers((current) => ({ ...current, [question.id]: index }));
                          setError("");
                        }}
                      >
                        <span className="runner-option__letter">{String.fromCharCode(65 + index)}</span>
                        {option}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}

            <section className="panel practical">
              <p className="eyebrow">Practical task</p>
              <h3>{assessment.practical.prompt}</h3>
              <ul className="requirement-list">
                {assessment.practical.requirements.map((requirement) => (
                  <li key={requirement}>
                    <Check size={14} aria-hidden="true" />
                    {requirement}
                  </li>
                ))}
              </ul>
              <textarea
                value={practical}
                onChange={(event) => {
                  setPractical(event.target.value);
                  setError("");
                }}
                rows={7}
                placeholder="Paste your link and add a sentence of reasoning…"
                aria-label="Practical task submission"
              />
              <div className="practical__meta">
                <span className={practical.trim().length >= 30 ? "is-enough" : ""}>
                  {practical.trim().length} characters (30 minimum)
                </span>
              </div>
            </section>

            {error && <p className="runner-error">{error}</p>}

            <div className="assessment-submit">
              <Button variant="gold" onClick={submit}>
                Submit assessment <ArrowRight size={15} />
              </Button>
              <p>You can retake this assessment; only your best pass counts for unlocking.</p>
            </div>
          </div>

          <aside className="assessment-side">
            <section className="panel">
              <h2>Before you submit</h2>
              <ul className="check-list">
                <li className={allAnswered ? "is-met" : ""}>
                  {allAnswered ? <Check size={14} /> : <X size={14} />}
                  All {assessment.questions.length} questions answered
                </li>
                <li className={practicalReady ? "is-met" : ""}>
                  {practicalReady ? <Check size={14} /> : <X size={14} />}
                  Practical task includes reasoning
                </li>
              </ul>
            </section>

            {existing && (
              <section className="panel">
                <div className="panel__head">
                  <h2>Previous attempt</h2>
                </div>
                <p className="side-copy">
                  Scored {existing.score}% on {existing.submittedAt} after {existing.attempts}{" "}
                  attempt{existing.attempts > 1 ? "s" : ""}.
                </p>
              </section>
            )}

            <section className="panel panel--tip">
              <h2>Need a refresher?</h2>
              <p>
                The assessment only covers week {number}. Revisit the lessons, then come back — the
                clock is not running.
              </p>
              <Link className="btn btn--soft btn--sm btn--block" to={`/learn/week/${number}`}>
                Review week {number}
              </Link>
            </section>

            {number < 12 && currentWeek >= number && (
              <p className="side-hint">
                Passing opens week {number + 1}. Failing keeps you here with feedback.
              </p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
