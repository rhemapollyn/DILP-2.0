import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  GripVertical,
  Play,
  RotateCcw,
  Send,
  X,
} from "lucide-react";

import { Button } from "../common";
import { CodeEditor } from "../common/CodeEditor";
import type { EditorLanguage } from "../common/CodeEditor";
import { runPython } from "../../lib/python";
import { useAuth } from "../../state/auth";
import type { Activity, QuizQuestion } from "../../types/learner";

interface RunnerProps {
  activity: Activity;
  onComplete: () => void;
  demo?: boolean;
}

/* -------------------------------------------------------------------- quiz */

function QuizRunner({ questions, onPass }: { questions: QuizQuestion[]; onPass: () => void }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);

  const correct = questions.filter((question) => answers[question.id] === question.answer).length;
  const score = Math.round((correct / questions.length) * 100);
  const passed = score >= 50;
  const allAnswered = questions.every((question) => answers[question.id] !== undefined);

  return (
    <div className="runner">
      {questions.map((question, questionIndex) => (
        <section key={question.id} className="runner-question">
          <h3>
            <span>{questionIndex + 1}</span>
            {question.prompt}
          </h3>
          <div className="runner-options" role="radiogroup" aria-label={`Question ${questionIndex + 1}`}>
            {question.options.map((option, index) => {
              const selected = answers[question.id] === index;
              const state = !checked
                ? selected
                  ? "is-selected"
                  : ""
                : index === question.answer
                  ? "is-correct"
                  : selected
                    ? "is-wrong"
                    : "";
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`runner-option ${state}`}
                  onClick={() => {
                    setAnswers((current) => ({ ...current, [question.id]: index }));
                    setChecked(false);
                  }}
                >
                  <span className="runner-option__letter">{String.fromCharCode(65 + index)}</span>
                  {option}
                  {checked && index === question.answer && <CheckCircle2 size={16} />}
                </button>
              );
            })}
          </div>
          {checked && (
            <p className="runner-feedback">
              <strong>{answers[question.id] === question.answer ? "Correct." : "Not quite."}</strong>{" "}
              {question.explanation}
            </p>
          )}
        </section>
      ))}

      <div className="runner-foot">
        <Button
          variant="gold"
          disabled={!allAnswered}
          onClick={() => {
            setChecked(true);
            if (passed) onPass();
          }}
        >
          {checked ? "Check again" : "Submit answers"}
        </Button>
        {checked && (
          <span className={`runner-score ${passed ? "is-pass" : "is-fail"}`}>
            {correct}/{questions.length} correct · {score}%
          </span>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- code / sql */

function previewDoc(language: string, code: string): string {
  const errorCapture =
    "<script>window.addEventListener('error',function(e){document.documentElement.setAttribute('data-lab-error',String(e.message||'error'));});</script>";
  if (language === "html") {
    return `<!doctype html><html><head><meta charset="utf-8">${errorCapture}</head><body>${code}</body></html>`;
  }
  if (language === "js") {
    return `<!doctype html><html><head><meta charset="utf-8">${errorCapture}</head><body><main id="app"></main><script>${code}<\/script></body></html>`;
  }
  return `<!doctype html><html><head><meta charset="utf-8">${errorCapture}<style>${code}</style></head><body><div class="track-grid"><article class="track-card">One</article><article class="track-card">Two</article><article class="track-card">Three</article></div></body></html>`;
}

function CodeRunner({ activity, onComplete, demo }: RunnerProps) {
  const task = activity.code;
  const starter = (demo ? task?.solution : undefined) ?? task?.starter ?? "";
  const [value, setValue] = useState(starter);
  const [checked, setChecked] = useState(false);
  const [running, setRunning] = useState(false);
  const [execution, setExecution] = useState<{ ok: boolean; message: string } | null>(null);
  const [doc, setDoc] = useState("");
  const frameRef = useRef<HTMLIFrameElement>(null);
  const pendingRef = useRef(false);

  if (!task) return null;

  const language = task.language;
  const usesFramework = /(fastapi|pydantic|sqlalchemy)/i.test(value);
  const runnable = language !== "sql" && !(language === "python" && usesFramework);

  const results = task.checks.map((check) => ({
    ...check,
    met: value.toLowerCase().includes(check.mustInclude.toLowerCase()),
  }));
  const allMet = results.every((result) => result.met);

  const finishPreviewRun = () => {
    const inner = frameRef.current?.contentDocument;
    const failure = inner?.documentElement.getAttribute("data-lab-error") ?? "";
    setExecution(
      failure
        ? { ok: false, message: `Your code threw: ${failure}` }
        : {
            ok: true,
            message: language === "css" ? "Stylesheet applied to the preview." : "Ran with no errors.",
          },
    );
    setRunning(false);
  };

  const run = async () => {
    setRunning(true);
    setChecked(false);
    if (language === "html" || language === "css" || language === "js") {
      setDoc(previewDoc(language, value));
      pendingRef.current = true;
      window.setTimeout(() => {
        if (!pendingRef.current) return;
        pendingRef.current = false;
        finishPreviewRun();
      }, 700);
      return;
    }
    if (language === "python") {
      const result = await runPython(value);
      setExecution(
        result.error
          ? { ok: false, message: `Python raised: ${result.error.split("\n").slice(-1)[0]}` }
          : { ok: true, message: result.output || "Ran with no errors." },
      );
      setRunning(false);
      return;
    }
    setExecution(null);
    setRunning(false);
  };

  return (
    <div className="runner">
      <CodeEditor
        value={value}
        onChange={(next) => {
          setValue(next);
          setChecked(false);
          setExecution(null);
        }}
        language={language as EditorLanguage}
        label={task.filename}
        rows={14}
      />

      {runnable && (
        <div className="runner-run">
          <Button variant="soft" size="sm" icon={<Play size={14} />} onClick={() => void run()} disabled={running}>
            {running ? "Running…" : "Run code"}
          </Button>
          {execution && (
            <p className={execution.ok ? "runner-run__ok" : "runner-run__error"} role="status">
              {execution.ok ? <Check size={13} /> : <X size={13} />} {execution.message}
            </p>
          )}
          {language === "python" && usesFramework && (
            <p className="runner-hint">
              This exercise imports FastAPI, which is not installed in the browser runtime. The
              requirement checks review the structure of your routes.
            </p>
          )}
        </div>
      )}

      {language === "html" || language === "css" || language === "js" ? (
        <div className="runner-preview">
          <span>Live output</span>
          <iframe
            ref={frameRef}
            title={`${task.filename} output`}
            srcDoc={doc}
            sandbox="allow-scripts"
            onLoad={() => {
              if (!pendingRef.current) return;
              pendingRef.current = false;
              finishPreviewRun();
            }}
          />
        </div>
      ) : null}

      <div className="runner-checks">
        <h3>Requirement checks</h3>
        <ul>
          {results.map((result) => (
            <li key={result.label} className={checked ? (result.met ? "is-met" : "is-missing") : ""}>
              {checked ? (
                result.met ? (
                  <Check size={14} />
                ) : (
                  <X size={14} />
                )
              ) : (
                <span className="runner-checks__dot" />
              )}
              {result.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="runner-foot">
        <Button
          variant="gold"
          onClick={() => {
            setChecked(true);
            if (allMet && (execution?.ok ?? true)) onComplete();
          }}
        >
          <Send size={15} /> Check &amp; submit
        </Button>
        <button type="button" className="runner-editor__reset" onClick={() => { setValue(starter); setExecution(null); setChecked(false); }}>
          <RotateCcw size={13} /> Reset
        </button>
        <p className="runner-hint">
          {checked && !allMet
            ? "Some requirements are still missing — keep going, nothing is lost."
            : checked && execution && !execution.ok
              ? "Fix the runtime error above, then check again."
              : task.hint}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ sheet */

function GridRunner({ activity, onComplete, demo }: RunnerProps) {
  const sheet = activity.sheet;
  const [rows, setRows] = useState<string[][]>(() => {
    const source = (demo ? sheet?.solution : undefined) ?? sheet?.rows ?? [];
    return source.map((row) => [...row]);
  });
  const [checked, setChecked] = useState(false);

  if (!sheet) return null;

  const normalise = (value: string) => value.replace(/\s/g, "").replace(/,/g, "").toLowerCase();
  const met = (task: { cell: string; expect: string }) => {
    const match = /^([A-Z]+)(\d+)$/.exec(task.cell);
    if (!match) return false;
    const column = match[1].charCodeAt(0) - 65;
    const row = Number(match[2]) - 1;
    return normalise(rows[row]?.[column] ?? "") === normalise(task.expect);
  };
  const results = (sheet.tasks ?? []).map((task) => ({ ...task, met: met(task) }));
  const allMet = results.every((result) => result.met);

  return (
    <div className="runner">
      <div className="runner-sheet">
        <table>
          <thead>
            <tr>
              <th className="runner-sheet__gutter" aria-hidden="true" />
              {sheet.columns.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                <th scope="row" className="runner-sheet__gutter">
                  {rowIndex + 1}
                </th>
                {sheet.columns.map((column, columnIndex) => (
                  <td key={column}>
                    <input
                      value={row[columnIndex] ?? ""}
                      aria-label={`${column} row ${rowIndex + 1}`}
                      onChange={(event) => {
                        const next = event.target.value;
                        setRows((current) =>
                          current.map((cells, index) =>
                            index === rowIndex
                              ? cells.map((cell, cellIndex) => (cellIndex === columnIndex ? next : cell))
                              : cells,
                          ),
                        );
                        setChecked(false);
                      }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="runner-checks">
        <h3>Cells still needed</h3>
        <ul>
          {results.map((result) => (
            <li key={result.cell} className={checked ? (result.met ? "is-met" : "is-missing") : ""}>
              {checked ? (
                result.met ? (
                  <Check size={14} />
                ) : (
                  <X size={14} />
                )
              ) : (
                <span className="runner-checks__dot" />
              )}
              {result.label}
              {!result.met && <em>({result.cell})</em>}
            </li>
          ))}
        </ul>
      </div>

      <div className="runner-foot">
        <Button
          variant="gold"
          onClick={() => {
            setChecked(true);
            if (allMet) onComplete();
          }}
        >
          Check the sheet
        </Button>
        <p className="runner-hint">Percentages should include the % sign, for example 5.7%.</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ order */

function OrderRunner({ activity, onComplete, demo }: RunnerProps) {
  const task = activity.order;
  const [items, setItems] = useState<string[]>(() =>
    demo && task?.correct.length ? task.correct : task?.items ?? [],
  );
  const [checked, setChecked] = useState(false);

  if (!task) return null;

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((current) => {
      const next = [...current];
      const [removed] = next.splice(index, 1);
      next.splice(target, 0, removed);
      return next;
    });
    setChecked(false);
  };

  const correctCount = items.filter((item, index) => item === task.correct[index]).length;
  const allCorrect = correctCount === task.correct.length;

  return (
    <div className="runner">
      <ol className="runner-order">
        {items.map((item, index) => {
          const isRight = checked && item === task.correct[index];
          return (
            <li key={item} className={checked ? (isRight ? "is-met" : "is-missing") : ""}>
              <GripVertical size={16} className="runner-order__grip" aria-hidden="true" />
              <span className="runner-order__num">{index + 1}</span>
              <span className="runner-order__label">{item}</span>
              <span className="runner-order__controls">
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label="Move up">
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === items.length - 1}
                  aria-label="Move down"
                >
                  <ArrowDown size={14} />
                </button>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="runner-foot">
        <Button
          variant="gold"
          onClick={() => {
            setChecked(true);
            if (allCorrect) onComplete();
          }}
        >
          Check the order
        </Button>
        {checked && (
          <span className={`runner-score ${allCorrect ? "is-pass" : "is-fail"}`}>
            {correctCount}/{task.correct.length} in the right position
          </span>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------- written / link */

function WrittenRunner({ activity, onComplete, demo }: RunnerProps) {
  const deliverable = activity.deliverable;
  const [value, setValue] = useState(() =>
    demo
      ? `On this task I applied ${activity.title.toLowerCase()} from week ${activity.weekNumber}. I broke the work into small steps, implemented each one, and checked the result against the brief. The main decision was to keep the solution simple and test it with a real example before calling it done. I verified it against every requirement: ${activity.requirements.join("; ")}.`
      : "",
  );
  const [error, setError] = useState("");

  if (!deliverable) return null;

  const chars = value.trim().length;
  const enough = chars >= 120;

  return (
    <div className="runner">
      <label className="runner-field">
        <span>{deliverable.label}</span>
        <textarea
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError("");
          }}
          placeholder={deliverable.placeholder}
          rows={9}
        />
      </label>
      <div className="runner-foot runner-foot--stack">
        <div className="runner-meter">
          <span className={enough ? "is-enough" : ""}>{chars} characters</span>
          <em>{deliverable.helper}</em>
        </div>
        <Button
          variant="gold"
          onClick={() => {
            if (!enough) {
              setError("Write at least 120 characters so your facilitator can see your reasoning.");
              return;
            }
            onComplete();
          }}
        >
          <Send size={15} /> Submit response
        </Button>
        {error && <p className="runner-error">{error}</p>}
      </div>
    </div>
  );
}

function LinkRunner({ activity, onComplete, demo }: RunnerProps) {
  const deliverable = activity.deliverable;
  const [value, setValue] = useState(() =>
    demo ? "https://github.com/rhema/dilp-practice" : "",
  );
  const [error, setError] = useState("");

  if (!deliverable) return null;

  const valid = /^https?:\/\/.+\..+/.test(value.trim());

  return (
    <div className="runner">
      <label className="runner-field">
        <span>{deliverable.label}</span>
        <input
          type="url"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError("");
          }}
          placeholder={deliverable.placeholder}
        />
        <em>{deliverable.helper}</em>
      </label>
      <div className="runner-foot">
        <Button
          variant="gold"
          onClick={() => {
            if (!valid) {
              setError("That does not look like a link. It should start with https://");
              return;
            }
            onComplete();
          }}
        >
          <Send size={15} /> Submit link
        </Button>
        {error && <p className="runner-error">{error}</p>}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- export */

export function ActivityRunner({ activity, onComplete }: RunnerProps) {
  const { account } = useAuth();
  const demo = account?.plan === "demo";

  if (activity.kind === "quiz" && activity.questions) {
    return <QuizRunner questions={activity.questions} onPass={onComplete} />;
  }
  if (activity.kind === "grid")
    return <GridRunner activity={activity} onComplete={onComplete} demo={demo} />;
  if (activity.kind === "order")
    return <OrderRunner activity={activity} onComplete={onComplete} demo={demo} />;
  if (activity.kind === "written")
    return <WrittenRunner activity={activity} onComplete={onComplete} demo={demo} />;
  if (activity.kind === "deliverable")
    return <LinkRunner activity={activity} onComplete={onComplete} demo={demo} />;
  return <CodeRunner activity={activity} onComplete={onComplete} demo={demo} />;
}
