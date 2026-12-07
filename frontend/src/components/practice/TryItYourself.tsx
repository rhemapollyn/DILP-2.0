import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Code2,
  Eye,
  Layers,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Type,
  X,
} from "lucide-react";

import type { TrackId } from "../../types/landing";
import type { Lesson } from "../../types/learner";
import type { LabCheck, LabConfig, LabContext } from "../../data/labs";
import { getLabConfig } from "../../data/labs";
import { CodeEditor } from "../common/CodeEditor";
import { runPython } from "../../lib/python";
import { useAuth } from "../../state/auth";

/* ---------------------------------------------------------------- shared */

const FLAG_PREFIX = "dilp.tryit.v2";

/** Lab completion flags are per account, so the demo's work never unlocks a student's lesson. */
export function tryItFlagKey(accountId: string | undefined, lessonId: string): string {
  return `${FLAG_PREFIX}.${accountId ?? "guest"}.${lessonId}`;
}

function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "passed";
  } catch {
    return false;
  }
}

function writeFlag(key: string, value: boolean) {
  try {
    if (value) window.localStorage.setItem(key, "passed");
    else window.localStorage.removeItem(key);
  } catch {
    /* storage can be unavailable in private mode — the lab still works in-session */
  }
}

function readDraft<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveDraft(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* non-fatal */
  }
}

interface LabProps {
  lesson: Lesson;
  config: LabConfig;
  draftKey: string;
  demo: boolean;
  onPass: () => void;
}

interface CheckResult {
  label: string;
  met: boolean;
}

function CheckList({ results, checked }: { results: CheckResult[]; checked: boolean }) {
  return (
    <ul className="tryit-checks">
      {results.map((result) => (
        <li key={result.label} className={checked ? (result.met ? "is-met" : "is-missing") : ""}>
          {checked ? (
            result.met ? (
              <Check size={13} aria-hidden="true" />
            ) : (
              <X size={13} aria-hidden="true" />
            )
          ) : (
            <span className="tryit-checks__dot" aria-hidden="true" />
          )}
          {result.label}
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------- frontend */

function compose(html: string, css: string, js: string): string {
  // Runs inside the sandboxed page: captures real console output and the first
  // uncaught error so the learner sees them in the lab, not only in devtools.
  const errorCapture = `<script>
(function(){
  var logs = [];
  function write() {
    try { document.documentElement.setAttribute('data-lab-log', JSON.stringify(logs.slice(-20))); } catch (e) {}
  }
  function wrap(kind) {
    return function () {
      try {
        logs.push(kind + ': ' + Array.prototype.map.call(arguments, function (value) {
          if (typeof value === 'object' && value !== null) { try { return JSON.stringify(value); } catch (e) { return String(value); } }
          return String(value);
        }).join(' '));
        write();
      } catch (e) {}
    };
  }
  console.log = wrap('log');
  console.info = wrap('info');
  console.warn = wrap('warn');
  console.error = wrap('error');
  window.addEventListener('error', function (event) {
    try {
      document.documentElement.setAttribute('data-lab-error', String(event.message || 'error'));
      logs.push('error: ' + String(event.message || 'error'));
      write();
    } catch (e) {}
  });
})();
</script>`;
  if (/<html[\s>]/i.test(html)) {
    const withHead = /<\/head>/i.test(html)
      ? html.replace(/<\/head>/i, `<style>${css}</style></head>`)
      : html;
    const withJs = js
      ? withHead.replace(/<\/body>/i, `${errorCapture}<script>${js}<\/script></body>`)
      : withHead;
    return withJs;
  }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style>${errorCapture}</head><body>${html}${js ? `<script>${js}<\/script>` : ""}</body></html>`;
}

function FrontendLab({ lesson, config, draftKey, demo, onPass }: LabProps) {
  const defaults = useMemo(
    () => ({
      html: (demo ? config.demo?.starter : undefined) ?? config.starter,
      css: (demo ? config.demo?.css : undefined) ?? config.css ?? "",
      js: (demo ? config.demo?.js : undefined) ?? config.js ?? "",
    }),
    [config, demo],
  );

  const initial = useMemo(() => {
    const saved = readDraft<Partial<typeof defaults>>(draftKey, defaults);
    // A draft saved by an older build may only contain html; every pane must
    // still receive a string or the editor cannot render.
    return {
      html: typeof saved.html === "string" ? saved.html : defaults.html,
      css: typeof saved.css === "string" ? saved.css : defaults.css,
      js: typeof saved.js === "string" ? saved.js : defaults.js,
    };
  }, [draftKey, defaults]);

  const [html, setHtml] = useState(initial.html);
  const [css, setCss] = useState(initial.css);
  const [js, setJs] = useState(initial.js);
  const [tab, setTab] = useState<"code" | "preview">("code");
  const [doc, setDoc] = useState(() => compose(initial.html, initial.css, initial.js));
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<CheckResult[]>([]);
  const [runtimeError, setRuntimeError] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const pendingRef = useRef(false);

  const readOutput = () => {
    const doc = frameRef.current?.contentDocument;
    if (!doc) return;
    setRuntimeError(doc.documentElement.getAttribute("data-lab-error") ?? "");
    try {
      const raw = doc.documentElement.getAttribute("data-lab-log");
      setLogs(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setLogs([]);
    }
  };

  useEffect(() => {
    saveDraft(draftKey, { html, css, js });
  }, [draftKey, html, css, js]);

  const run = () => {
    setRuntimeError("");
    setLogs([]);
    setDoc(compose(html, css, js));
    setTab("preview");
    window.setTimeout(readOutput, 350);
  };

  const runChecks = () => {
    const context: LabContext = {
      doc: frameRef.current?.contentDocument ?? null,
      css,
      js,
      code: [html, css, js].join("\n"),
    };
    const computed = config.checks.map((item: LabCheck) => ({
      label: item.label,
      met: item.test(context),
    }));
    setResults(computed);
    setChecked(true);
    readOutput();
    if (computed.every((item) => item.met)) onPass();
  };

  const check = () => {
    setDoc(compose(html, css, js));
    setTab("preview");
    pendingRef.current = true;
    // The iframe's load event runs the checks; this is the fallback for a
    // frame that is already mounted and will not fire another load.
    window.setTimeout(() => {
      if (!pendingRef.current) return;
      pendingRef.current = false;
      runChecks();
    }, 700);
  };

  return (
    <div className="tryit-lab">
      <div className="tryit-tabs" role="tablist" aria-label="Editor and preview">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "code"}
          className={tab === "code" ? "tryit-tab is-active" : "tryit-tab"}
          onClick={() => setTab("code")}
        >
          <Code2 size={14} /> Code
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "preview"}
          className={tab === "preview" ? "tryit-tab is-active" : "tryit-tab"}
          onClick={() => setTab("preview")}
        >
          <Eye size={14} /> Preview
        </button>
      </div>

      <div className={tab === "code" ? "tryit-split" : "tryit-split is-preview"}>
        <div className="tryit-pane">
          <CodeEditor
            value={html}
            onChange={(value) => {
              setHtml(value);
              setChecked(false);
            }}
            language="html"
            label="index.html"
            rows={11}
          />
          {config.css !== undefined ? (
            <CodeEditor
              value={css}
              onChange={(value) => {
                setCss(value);
                setChecked(false);
              }}
              language="css"
              label="styles.css"
              rows={9}
            />
          ) : null}
          {config.js ? (
            <CodeEditor
              value={js}
              onChange={(value) => {
                setJs(value);
                setChecked(false);
              }}
              language="js"
              label="app.js"
              rows={8}
            />
          ) : null}
        </div>

        <div className="tryit-pane tryit-preview">
          <div className="tryit-preview__bar">
            <span>Live preview</span>
            <button
              type="button"
              className="tryit-mini"
              onClick={() => {
                setHtml(defaults.html);
                setCss(defaults.css);
                setJs(defaults.js);
                setDoc(compose(defaults.html, defaults.css, defaults.js));
                setChecked(false);
                setResults([]);
                setRuntimeError("");
                setLogs([]);
              }}
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>
          <iframe
            ref={frameRef}
            title={`${lesson.title} preview`}
            className="tryit-frame"
            srcDoc={doc}
            sandbox="allow-scripts allow-same-origin"
            onLoad={() => {
              if (!pendingRef.current) return;
              pendingRef.current = false;
              runChecks();
            }}
          />
        </div>
      </div>

      {(runtimeError || logs.length > 0) && (
        <div className="tryit-runtime" role="status">
          <span className="tryit-runtime__head">Output</span>
          {runtimeError && <p className="tryit-runtime__error">Error: {runtimeError}</p>}
          {logs.map((line, index) => (
            <p key={`${line}-${index}`} className={line.startsWith("error") ? "is-error" : ""}>
              {line}
            </p>
          ))}
        </div>
      )}

      <CheckList results={results} checked={checked} />

      <div className="tryit-foot">
        <button type="button" className="btn btn--sm" onClick={run}>
          <Play size={14} /> Run code
        </button>
        <button type="button" className="btn btn--gold btn--sm" onClick={check}>
          Check my page
        </button>
        {checked && results.every((item) => item.met) && (
          <span className="chip chip--mint">
            <Check size={11} /> All checks passed
          </span>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- python */

function PythonLab({ config, draftKey, demo, onPass }: LabProps) {
  const starter = (demo ? config.demo?.code : undefined) ?? config.starter;
  const [code, setCode] = useState(() => {
    const saved = readDraft(draftKey, starter);
    return typeof saved === "string" ? saved : starter;
  });
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const [booting, setBooting] = useState(false);

  useEffect(() => {
    saveDraft(draftKey, code);
  }, [draftKey, code]);

  const run = async () => {
    setRunning(true);
    setError("");
    setOutput("");
    setBooting(true);
    const result = await runPython(code, config.tests ?? "");
    setBooting(false);
    setRunning(false);
    if (result.error) {
      setError(result.error);
      setOutput(result.output);
      return;
    }
    setOutput(result.output || "Code ran with no output.");
    onPass();
  };

  return (
    <div className="tryit-lab">
      <div className="tryit-split">
        <div className="tryit-pane">
          <CodeEditor
            value={code}
            onChange={(value) => {
              setCode(value);
              setError("");
            }}
            language="python"
            label={config.filename}
            rows={16}
          />
        </div>
        <div className="tryit-pane">
          <div className="tryit-preview__bar">
            <span>Output console</span>
            <button
              type="button"
              className="tryit-mini"
              onClick={() => {
                setCode(starter);
                setOutput("");
                setError("");
              }}
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>
          <pre className="tryit-console" aria-live="polite">
            {error ? `Traceback\n${error}` : output || "Run your code to see the output here."}
          </pre>
        </div>
      </div>

      <p className="tryit-hint">
        Checks run inside the browser with a real Python runtime (Pyodide) — nothing is sent to a
        server, and the tests call your function with real values.
      </p>

      <div className="tryit-foot">
        <button type="button" className="btn btn--gold btn--sm" onClick={run} disabled={running}>
          <Play size={14} /> {running ? (booting ? "Starting Python…" : "Running…") : "Run & check"}
        </button>
        {output.includes("PASSED") && !error && (
          <span className="chip chip--mint">
            <Check size={11} /> All checks passed
          </span>
        )}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- sql */

function SqlLab({ config, draftKey, demo, onPass }: LabProps) {
  const starter = (demo ? config.demo?.code : undefined) ?? config.starter;
  const [code, setCode] = useState(() => {
    const saved = readDraft(draftKey, starter);
    return typeof saved === "string" ? saved : starter;
  });
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<CheckResult[]>([]);

  useEffect(() => {
    saveDraft(draftKey, code);
  }, [draftKey, code]);

  const check = () => {
    const context: LabContext = { doc: null, css: "", js: "", code };
    const computed = config.checks.map((item) => ({ label: item.label, met: item.test(context) }));
    setResults(computed);
    setChecked(true);
    if (computed.every((item) => item.met)) onPass();
  };

  return (
    <div className="tryit-lab">
      <div className="tryit-split">
        <div className="tryit-pane">
          <CodeEditor
            value={code}
            onChange={(value) => {
              setCode(value);
              setChecked(false);
            }}
            language="sql"
            label={config.filename}
            rows={14}
          />
        </div>
        <div className="tryit-pane">
          <div className="tryit-preview__bar">
            <span>Schema</span>
          </div>
          <pre className="tryit-console">
{`applications(
  id           integer primary key,
  track        text,
  status       text,  -- applied | admitted | rejected
  score        integer,
  submitted_at timestamp
)`}
          </pre>
        </div>
      </div>

      <CheckList results={results} checked={checked} />

      <div className="tryit-foot">
        <button type="button" className="btn btn--gold btn--sm" onClick={check}>
          Check my query
        </button>
        <button
          type="button"
          className="btn btn--soft btn--sm"
          onClick={() => {
            setCode(starter);
            setResults([]);
            setChecked(false);
          }}
        >
          <RotateCcw size={13} /> Reset
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- data */

type Sheet = Record<string, string>;

const SHEET_COLUMNS = ["A", "B", "C", "D", "E"];

function columnIndex(column: string): number {
  return column.charCodeAt(0) - 65;
}

function expandRange(range: string, getRaw: (ref: string) => string, depth: number): number[] {
  const match = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(range.trim().toUpperCase());
  if (!match) return [];
  const [, c1, r1, c2, r2] = match;
  const values: number[] = [];
  for (let column = columnIndex(c1); column <= columnIndex(c2); column += 1) {
    for (let row = Number(r1); row <= Number(r2); row += 1) {
      const ref = `${String.fromCharCode(65 + column)}${row}`;
      const numeric = evalCell(ref, getRaw, depth + 1);
      if (typeof numeric === "number" && Number.isFinite(numeric)) values.push(numeric);
    }
  }
  return values;
}

function evalCell(ref: string, getRaw: (ref: string) => string, depth = 0): number | string {
  if (depth > 12) return "#REF";
  const raw = getRaw(ref);
  if (!raw) return "";
  if (!raw.startsWith("=")) {
    const numeric = Number(raw.replace(/,/g, ""));
    return raw.trim() !== "" && Number.isFinite(numeric) ? numeric : raw;
  }

  let expression = raw.slice(1).trim();
  if (!expression) return "";

  const FUNCTIONS: Record<string, (values: number[]) => number> = {
    SUM: (values) => values.reduce((total, value) => total + value, 0),
    AVERAGE: (values) => (values.length ? values.reduce((total, value) => total + value, 0) / values.length : 0),
    COUNT: (values) => values.length,
    MIN: (values) => (values.length ? Math.min(...values) : 0),
    MAX: (values) => (values.length ? Math.max(...values) : 0),
  };

  expression = expression.replace(
    /\b(SUM|AVERAGE|COUNT|MIN|MAX)\(([A-Z]+\d+:[A-Z]+\d+)\)/gi,
    (_all, name: string, range: string) => {
      const values = expandRange(range, getRaw, depth);
      const fn = FUNCTIONS[name.toUpperCase()];
      return String(fn ? fn(values) : 0);
    },
  );

  expression = expression.replace(/\b([A-Z])(\d{1,3})\b/gi, (_all, column: string, row: string) => {
    const value = evalCell(`${column.toUpperCase()}${row}`, getRaw, depth + 1);
    return typeof value === "number" ? String(value) : "0";
  });

  if (!/^[0-9+\-*/().\s]+$/.test(expression)) return "#ERR";

  try {
    // eslint-disable-next-line no-new-func
    const result = new Function(`return (${expression});`)() as unknown;
    return typeof result === "number" && Number.isFinite(result) ? result : "#ERR";
  } catch {
    return "#ERR";
  }
}

function DataLab({ config, draftKey, demo, onPass }: LabProps) {
  const sheetConfig = config.sheet;
  const initialSheet = (demo ? config.demo?.sheet : undefined) ?? sheetConfig?.seed ?? {};
  const [sheet, setSheet] = useState<Sheet>(() => readDraft(draftKey, initialSheet));
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<CheckResult[]>([]);
  const [sortColumn, setSortColumn] = useState<string | null>(null);

  useEffect(() => {
    saveDraft(draftKey, sheet);
  }, [draftKey, sheet]);

  if (!sheetConfig) return null;

  const getRaw = (ref: string) => sheet[ref.toUpperCase()] ?? "";
  const display = (ref: string) => {
    const value = evalCell(ref, getRaw);
    if (typeof value === "number") return Number.isInteger(value) ? String(value) : value.toFixed(2);
    return value;
  };

  const check = () => {
    const normalise = (value: string) => value.replace(/\s/g, "").replace(/,/g, "").toLowerCase();
    const computed = sheetConfig.tasks.map((task) => ({
      label: `${task.label} (${task.cell})`,
      met: normalise(display(task.cell)) === normalise(task.expect),
    }));
    setResults(computed);
    setChecked(true);
    if (computed.every((item) => item.met)) onPass();
  };

  const sortedRows = useMemo(() => {
    const rows = Array.from({ length: sheetConfig.rows - 1 }, (_unused, index) => index + 2);
    if (!sortColumn) return rows;
    return [...rows].sort((left, right) => {
      const a = evalCell(`${sortColumn}${left}`, getRaw);
      const b = evalCell(`${sortColumn}${right}`, getRaw);
      if (typeof a === "number" && typeof b === "number") return b - a;
      return String(a).localeCompare(String(b));
    });
  }, [sortColumn, sheet, sheetConfig.rows]);

  return (
    <div className="tryit-lab">
      <div className="tryit-sheet-wrap">
        <table className="tryit-sheet">
          <thead>
            <tr>
              <th scope="col" className="tryit-sheet__gutter">
                #
              </th>
              {SHEET_COLUMNS.map((column) => (
                <th key={column} scope="col">
                  <button type="button" onClick={() => setSortColumn(column)} title={`Sort by ${column}`}>
                    {column}
                    {sortColumn === column ? <ChevronDown size={11} /> : null}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => (
              <tr key={row}>
                <th scope="row" className="tryit-sheet__gutter">
                  {row}
                </th>
                {SHEET_COLUMNS.map((column) => {
                  const ref = `${column}${row}`;
                  const raw = sheet[ref] ?? "";
                  const isFormula = raw.startsWith("=");
                  return (
                    <td key={ref} className={isFormula ? "is-formula" : ""}>
                      <input
                        value={raw}
                        aria-label={ref}
                        onChange={(event) => {
                          setSheet((current) => ({ ...current, [ref]: event.target.value }));
                          setChecked(false);
                        }}
                      />
                      {isFormula && <small>{display(ref)}</small>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="tryit-tasks">
        <strong>Your task</strong>
        <ol>
          <li>Fill every admit rate as applications ÷ admitted, to one decimal place with a %.</li>
          <li>Fill the total applications for the cohort.</li>
          <li>Click a column letter to sort the sheet.</li>
        </ol>
      </div>

      <CheckList results={results} checked={checked} />

      <div className="tryit-foot">
        <button type="button" className="btn btn--gold btn--sm" onClick={check}>
          Check the sheet
        </button>
        <button
          type="button"
          className="btn btn--soft btn--sm"
          onClick={() => {
            setSheet(initialSheet);
            setChecked(false);
            setResults([]);
          }}
        >
          <RotateCcw size={13} /> Reset data
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- product */

type ElementKind = "rect" | "text" | "button";

interface CanvasElement {
  id: string;
  kind: ElementKind;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
}

const CANVAS_STARTER: CanvasElement[] = [];

const SWATCHES = ["#0846a0", "#ffe0a3", "#ffc94a", "#f3f5f8", "#071f43", "#12b76a"];

function ProductLab({ config, draftKey, demo, onPass }: LabProps) {
  const initialElements = (demo ? config.demo?.design : undefined) ?? CANVAS_STARTER;
  const [elements, setElements] = useState<CanvasElement[]>(() => readDraft(draftKey, initialElements));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<CheckResult[]>([]);
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    saveDraft(draftKey, elements);
  }, [draftKey, elements]);

  const add = (kind: ElementKind) => {
    const id = `el-${Date.now().toString(36)}`;
    const preset: Record<ElementKind, Omit<CanvasElement, "id" | "kind">> = {
      rect: { label: "Image placeholder", x: 48, y: 96, w: 200, h: 120, fill: "#dbe7f8" },
      text: { label: "Headline", x: 48, y: 40, w: 220, h: 32, fill: "#071f43" },
      button: { label: "Get started", x: 48, y: 240, w: 150, h: 44, fill: "#ffc94a" },
    };
    setElements((current) => [...current, { id, kind, ...preset[kind] }]);
    setSelectedId(id);
    setChecked(false);
  };

  const update = (id: string, patch: Partial<CanvasElement>) => {
    setElements((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const selected = elements.find((item) => item.id === selectedId);
  const design = config.design;

  const check = () => {
    if (!design) return;
    const computed: CheckResult[] = [
      { label: `At least ${design.minElements} elements on the canvas`, met: elements.length >= design.minElements },
      { label: "A text element carries the headline", met: !design.needsText || elements.some((item) => item.kind === "text") },
      { label: `${design.minBlocks} content blocks (rectangles) are placed`, met: elements.filter((item) => item.kind === "rect").length >= design.minBlocks },
      { label: "A primary button is on the screen", met: !design.needsButton || elements.some((item) => item.kind === "button") },
      { label: "Every element sits inside the 640×420 frame", met: elements.every((item) => item.x >= 0 && item.y >= 0 && item.x + item.w <= 640 && item.y + item.h <= 420) },
    ];
    setResults(computed);
    setChecked(true);
    if (computed.every((item) => item.met)) onPass();
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>, element: CanvasElement) => {
    if (preview) return;
    const rect = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = {
      id: element.id,
      dx: event.clientX - rect.left - element.x,
      dy: event.clientY - rect.top - element.y,
    };
    setSelectedId(element.id);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const rect = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(0, Math.min(640 - 20, event.clientX - rect.left - drag.dx));
    const y = Math.max(0, Math.min(420 - 20, event.clientY - rect.top - drag.dy));
    update(drag.id, { x: Math.round(x), y: Math.round(y) });
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div className="tryit-lab">
      <div className="tryit-canvas-bar">
        <button type="button" className="tryit-mini" onClick={() => add("rect")}>
          <Plus size={12} /> Rectangle
        </button>
        <button type="button" className="tryit-mini" onClick={() => add("text")}>
          <Type size={12} /> Text
        </button>
        <button type="button" className="tryit-mini" onClick={() => add("button")}>
          <Layers size={12} /> Button
        </button>
        <span className="tryit-canvas-bar__spacer" />
        <button
          type="button"
          className="tryit-mini"
          onClick={() => setPreview((current) => !current)}
          aria-pressed={preview}
        >
          <Eye size={12} /> {preview ? "Exit preview" : "Preview"}
        </button>
        <button
          type="button"
          className="tryit-mini"
          onClick={() => {
            setElements(initialElements);
            setSelectedId(null);
            setChecked(false);
            setResults([]);
          }}
        >
          <RotateCcw size={12} /> Reset
        </button>
      </div>

      <div className="tryit-canvas-split">
        <div className={preview ? "tryit-canvas is-preview" : "tryit-canvas"}>
          {elements.map((element) => (
            <div
              key={element.id}
              className={`tryit-el tryit-el--${element.kind} ${selectedId === element.id ? "is-selected" : ""}`}
              style={{
                left: element.x,
                top: element.y,
                width: element.w,
                height: element.h,
                background: element.kind === "text" ? "transparent" : element.fill,
                color:
                  element.kind === "text"
                    ? element.fill
                    : element.fill === "#ffc94a" || element.fill === "#f3f5f8" || element.fill === "#ffe0a3"
                      ? "#071f43"
                      : "#ffffff",
              }}
              onPointerDown={(event) => onPointerDown(event, element)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              role="presentation"
            >
              {element.kind === "text" ? (
                <span style={{ fontWeight: 900, fontSize: 22 }}>{element.label}</span>
              ) : (
                <span>{element.label}</span>
              )}
            </div>
          ))}
          {elements.length === 0 && (
            <p className="tryit-canvas__empty">
              {design?.goal ?? "Add a heading, two content blocks and a button to build the screen."}
            </p>
          )}
        </div>

        <div className="tryit-inspector">
          <strong>Layers</strong>
          <ul className="tryit-layers">
            {elements.map((element) => (
              <li key={element.id}>
                <button
                  type="button"
                  className={selectedId === element.id ? "is-active" : ""}
                  onClick={() => setSelectedId(element.id)}
                >
                  {element.kind}
                  <em>{element.label}</em>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${element.label}`}
                  onClick={() => {
                    setElements((current) => current.filter((item) => item.id !== element.id));
                    setChecked(false);
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </li>
            ))}
          </ul>

          {selected && (
            <div className="tryit-inspector__controls">
              <label>
                <span>Label</span>
                <input value={selected.label} onChange={(event) => update(selected.id, { label: event.target.value })} />
              </label>
              <label>
                <span>Colour</span>
                <span className="tryit-swatches">
                  {SWATCHES.map((colour) => (
                    <button
                      key={colour}
                      type="button"
                      aria-label={`Use ${colour}`}
                      className={selected.fill === colour ? "is-active" : ""}
                      style={{ background: colour }}
                      onClick={() => update(selected.id, { fill: colour })}
                    />
                  ))}
                </span>
              </label>
              <div className="tryit-inspector__row">
                <label>
                  <span>X</span>
                  <input
                    type="number"
                    value={selected.x}
                    onChange={(event) => update(selected.id, { x: Number(event.target.value) })}
                  />
                </label>
                <label>
                  <span>Y</span>
                  <input
                    type="number"
                    value={selected.y}
                    onChange={(event) => update(selected.id, { y: Number(event.target.value) })}
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      <CheckList results={results} checked={checked} />

      <div className="tryit-foot">
        <button type="button" className="btn btn--gold btn--sm" onClick={check}>
          Check the wireframe
        </button>
        <span className="tryit-hint">{design?.goal}</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- cyber */

interface LogLine {
  id: string;
  at: string;
  severity: "info" | "warning" | "critical";
  source: string;
  message: string;
}

const LOG_SAMPLE: LogLine[] = [
  { id: "l1", at: "02:14:07", severity: "warning", source: "10.0.4.18", message: "Failed password for admin (attempt 1)" },
  { id: "l2", at: "02:14:31", severity: "warning", source: "10.0.4.18", message: "Failed password for admin (attempt 2)" },
  { id: "l3", at: "02:14:58", severity: "warning", source: "10.0.4.18", message: "Failed password for admin (attempt 3)" },
  { id: "l4", at: "02:15:02", severity: "info", source: "10.0.4.9", message: "Accepted publickey for deploy" },
  { id: "l5", at: "02:15:44", severity: "critical", source: "10.0.4.18", message: "Failed password for admin (attempt 4)" },
  { id: "l6", at: "02:16:10", severity: "warning", source: "10.0.7.22", message: "Failed password for guest (attempt 1)" },
  { id: "l7", at: "02:18:03", severity: "info", source: "10.0.4.9", message: "Session opened for deploy" },
  { id: "l8", at: "02:21:19", severity: "warning", source: "10.0.7.22", message: "Failed password for guest (attempt 2)" },
];

function CyberLab({ config, demo, onPass }: LabProps) {
  const [severity, setSeverity] = useState<"all" | LogLine["severity"]>("all");
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState(() => (demo ? config.demo?.answer ?? "" : ""));
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(false);

  const visible = LOG_SAMPLE.filter((line) => {
    const matchesSeverity = severity === "all" || line.severity === severity;
    const haystack = `${line.source} ${line.message}`.toLowerCase();
    return matchesSeverity && haystack.includes(query.toLowerCase());
  });

  const task = config.logs;

  const check = () => {
    setChecked(true);
    const right = answer.trim() === task?.answer;
    setCorrect(right);
    if (right) onPass();
  };

  return (
    <div className="tryit-lab">
      <div className="tryit-logbar">
        <label className="tryit-logbar__search">
          <Search size={13} aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the log, e.g. failed"
            aria-label="Search log lines"
          />
        </label>
        <div className="tryit-logbar__filters" role="group" aria-label="Filter by severity">
          {(["all", "info", "warning", "critical"] as const).map((level) => (
            <button
              key={level}
              type="button"
              className={severity === level ? "is-active" : ""}
              onClick={() => setSeverity(level)}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      <div className="tryit-log">
        <table>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Severity</th>
              <th scope="col">Source</th>
              <th scope="col">Event</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((line) => (
              <tr key={line.id}>
                <td>{line.at}</td>
                <td>
                  <span className={`tryit-log__sev is-${line.severity}`}>{line.severity}</span>
                </td>
                <td>{line.source}</td>
                <td>{line.message}</td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={4}>No log lines match that filter.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="tryit-tasks">
        <strong>Investigate</strong>
        <p>{task?.question}</p>
      </div>

      <div className="tryit-answer">
        <input
          value={answer}
          onChange={(event) => {
            setAnswer(event.target.value);
            setChecked(false);
          }}
          placeholder="e.g. 10.0.4.18"
          aria-label="Your answer"
        />
        <button type="button" className="btn btn--gold btn--sm" onClick={check}>
          Check answer
        </button>
        {checked && (
          <span className={correct ? "chip chip--mint" : "chip chip--peach"}>
            {correct ? task?.expected : "Not yet. Count from the whole log, not the filtered view."}
          </span>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- shell */

const LAB_COPY: Record<TrackId, { title: string; blurb: string }> = {
  frontend: {
    title: "Try it yourself — browser workspace",
    blurb: "Edit the HTML and CSS, run it, and check the page against the brief.",
  },
  backend: {
    title: "Try it yourself — Python workspace",
    blurb: "Write the function, run it with real assertions, and read the traceback if it fails.",
  },
  data: {
    title: "Try it yourself — data workspace",
    blurb: "Use the spreadsheet, query editor or Python runtime this lesson calls for.",
  },
  product: {
    title: "Try it yourself — design canvas",
    blurb: "Place frames, text and buttons, drag them into a wireframe, then check the layout.",
  },
  cyber: {
    title: "Try it yourself — security log lab",
    blurb: "Filter and search sample authentication logs, then answer the investigation question.",
  },
};

export function TryItYourself({
  lesson,
  trackId,
  onPassed,
  alreadyPassed = false,
}: {
  lesson: Lesson;
  trackId: TrackId;
  onPassed: () => void;
  /** The lesson is already complete on this record, so its practice counts as done. */
  alreadyPassed?: boolean;
}) {
  const { account } = useAuth();
  const demo = account?.plan === "demo";
  const flagKey = tryItFlagKey(account?.id, lesson.id);
  const draftKey = `${FLAG_PREFIX}.draft.${account?.id ?? "guest"}.${lesson.id}`;
  const [passed, setPassed] = useState(() => alreadyPassed || readFlag(flagKey));
  const config = useMemo(() => getLabConfig(trackId, lesson), [trackId, lesson]);

  const handlePass = () => {
    if (!passed) {
      setPassed(true);
      writeFlag(flagKey, true);
      onPassed();
    }
  };

  const copy = LAB_COPY[trackId];
  const props: LabProps = { lesson, config, draftKey, demo, onPass: handlePass };
  const stage =
    lesson.kind === "reading"
      ? { kicker: "Guided practice", note: "Follow the steps above. Nothing here is a test yet." }
      : lesson.kind === "demo"
        ? { kicker: "Try it yourself", note: "The idea has been taught and demonstrated — now change it yourself." }
        : { kicker: "Independent practice", note: "Work without the demonstration. Errors are feedback, not failure." };

  return (
    <section className="tryit" aria-labelledby="tryit-title">
      <header className="tryit__head">
        <div>
          <p className="tryit__kicker">{stage.kicker}</p>
          <h2 id="tryit-title">{copy.title}</h2>
          <p className="tryit__blurb">{config.blurb || copy.blurb}</p>
          <p className="tryit__stage-note">{stage.note}</p>
        </div>
        <span className={passed ? "chip chip--mint" : "chip"}>
          {passed ? <Check size={11} /> : null}
          {passed ? "Practice passed" : "Required to finish"}
        </span>
      </header>

      {config.kind === "frontend" && <FrontendLab {...props} />}
      {config.kind === "python" && <PythonLab {...props} />}
      {config.kind === "sql" && <SqlLab {...props} />}
      {config.kind === "sheet" && <DataLab {...props} />}
      {config.kind === "design" && <ProductLab {...props} />}
      {config.kind === "logs" && <CyberLab {...props} />}

      <p className="tryit-hint">{config.hint}</p>
    </section>
  );
}
