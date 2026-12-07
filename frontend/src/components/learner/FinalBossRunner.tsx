import { useEffect, useRef, useState } from "react";
import { Check, CircleAlert, Play, RotateCcw, Terminal } from "lucide-react";

import { CodeEditor } from "../common/CodeEditor";
import { runPython } from "../../lib/python";
import type { FinalBossProject } from "../../data/finalBoss";

/**
 * Runs the preloaded final Boss project.
 *
 * HTML projects are rendered in a sandboxed frame and the expected marker is
 * read from the real DOM. Python projects run in the browser's Python runtime
 * and must print the expected marker. `onCleared` fires only after that check
 * passes, so clearing the Boss Level depends on a real execution.
 */

interface Props {
  project: FinalBossProject;
  onCleared: () => void;
}

function buildDocument(project: FinalBossProject): string {
  const html = project.html ?? "";
  const capture = `<script>
window.addEventListener('error', function (event) {
  try { document.documentElement.setAttribute('data-lab-error', String(event.message || 'error')); } catch (e) {}
});
</script>`;
  const css = `<style>${project.css ?? ""}</style>`;
  if (/<html[\s>]/i.test(html)) {
    return /<\/head>/i.test(html)
      ? html.replace(/<\/head>/i, `${css}${capture}</head>`)
      : html;
  }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${css}${capture}</head><body>${html}</body></html>`;
}

export function FinalBossRunner({ project, onCleared }: Props) {
  const [html, setHtml] = useState(project.html ?? "");
  const [css, setCss] = useState(project.css ?? "");
  const [code, setCode] = useState(project.code ?? "");
  const [tab, setTab] = useState<"html" | "css" | "output">(project.kind === "html" ? "html" : "output");
  const [doc, setDoc] = useState("");
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [passed, setPassed] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const pendingRef = useRef(false);
  const clearedRef = useRef(false);

  useEffect(() => {
    if (!passed || clearedRef.current) return;
    clearedRef.current = true;
    onCleared();
  }, [passed, onCleared]);

  const finishHtmlRun = () => {
    const inner = frameRef.current?.contentDocument;
    if (!inner) {
      setRunning(false);
      setError("The preview frame did not load. Run again.");
      return;
    }
    const runtimeError = inner.documentElement.getAttribute("data-lab-error") ?? "";
    if (runtimeError) {
      setError(runtimeError);
      setOutput("");
      setRunning(false);
      return;
    }
    const marker = inner.querySelector(project.expected);
    const parts = inner.querySelectorAll("[data-part]").length;
    const scriptRan = inner.documentElement.getAttribute("data-script-ran") === "true";
    if (marker && scriptRan) {
      setOutput(`Rendered ${parts} working section(s) and ran ${project.filename}'s script successfully.`);
      setPassed(true);
    } else if (marker) {
      setError("The page rendered but its script did not run. Check the HTML and run again.");
      setPassed(false);
    } else {
      setOutput(`The page loaded but did not render the expected build marker (${project.expected}).`);
      setPassed(false);
    }
    setRunning(false);
  };

  const run = async () => {
    setRunning(true);
    setError("");
    setOutput("");
    if (project.kind === "html") {
      setDoc(buildDocument({ ...project, html, css }));
      setTab("output");
      pendingRef.current = true;
      window.setTimeout(() => {
        if (!pendingRef.current) return;
        pendingRef.current = false;
        finishHtmlRun();
      }, 800);
      return;
    }

    const result = await runPython(code);
    setRunning(false);
    if (result.error) {
      setError(result.error);
      setOutput(result.output);
      return;
    }
    setOutput(result.output.trim() || "The script ran with no output.");
    setPassed(result.output.includes(project.expected));
  };

  const reset = () => {
    setHtml(project.html ?? "");
    setCss(project.css ?? "");
    setCode(project.code ?? "");
    setDoc("");
    setOutput("");
    setError("");
    setPassed(false);
    clearedRef.current = false;
  };

  return (
    <section className="panel final-boss" aria-labelledby="final-boss-title">
      <div className="panel__head">
        <h2 id="final-boss-title">Final project workspace</h2>
        <span className={passed ? "chip chip--mint" : "chip chip--gold"}>
          {passed ? (
            <>
              <Check size={11} /> Build verified
            </>
          ) : (
            "Preloaded · press Run"
          )}
        </span>
      </div>

      <p className="side-copy">{project.summary}</p>

      <ul className="requirement-list final-boss__checks">
        {project.checklist.map((item) => (
          <li key={item}>
            <Check size={14} aria-hidden="true" /> {item}
          </li>
        ))}
      </ul>

      {project.kind === "html" ? (
        <>
          <div className="tryit-tabs" role="tablist" aria-label="Final project files">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "html"}
              className={tab === "html" ? "tryit-tab is-active" : "tryit-tab"}
              onClick={() => setTab("html")}
            >
              {project.filename}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "css"}
              className={tab === "css" ? "tryit-tab is-active" : "tryit-tab"}
              onClick={() => setTab("css")}
            >
              styles.css
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "output"}
              className={tab === "output" ? "tryit-tab is-active" : "tryit-tab"}
              onClick={() => setTab("output")}
            >
              Preview
            </button>
          </div>

          <div className="final-boss__split">
            <div className="final-boss__editor">
              {tab === "html" && (
                <CodeEditor
                  value={html}
                  onChange={(value) => {
                    setHtml(value);
                    setPassed(false);
                    clearedRef.current = false;
                  }}
                  language="html"
                  label={project.filename}
                  rows={18}
                />
              )}
              {tab === "css" && (
                <CodeEditor
                  value={css}
                  onChange={(value) => {
                    setCss(value);
                    setPassed(false);
                    clearedRef.current = false;
                  }}
                  language="css"
                  label="styles.css"
                  rows={18}
                />
              )}
              {tab === "output" && (
                <iframe
                  ref={frameRef}
                  title={`${project.title} preview`}
                  className="tryit-frame final-boss__frame"
                  srcDoc={doc}
                  sandbox="allow-scripts allow-same-origin"
                  onLoad={() => {
                    if (!pendingRef.current) return;
                    pendingRef.current = false;
                    finishHtmlRun();
                  }}
                />
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="final-boss__split">
          <div className="final-boss__editor">
            <CodeEditor
              value={code}
              onChange={(value) => {
                setCode(value);
                setPassed(false);
                clearedRef.current = false;
              }}
              language="python"
              label={project.filename}
              rows={18}
            />
          </div>
        </div>
      )}

      {(output || error) && (
        <div className="tryit-runtime" role="status">
          <span className="tryit-runtime__head">
            <Terminal size={12} /> Execution output
          </span>
          {error && (
            <p className="tryit-runtime__error">
              <CircleAlert size={12} /> {error}
            </p>
          )}
          {output &&
            output.split("\n").map((line, index) => (
              <p key={`${line}-${index}`} className={line.includes("FINAL BUILD OK") ? "is-success" : ""}>
                {line}
              </p>
            ))}
        </div>
      )}

      <div className="tryit-foot">
        <button type="button" className="btn btn--gold btn--sm" onClick={() => void run()} disabled={running}>
          <Play size={14} /> {running ? "Running…" : "Run final project"}
        </button>
        <button type="button" className="btn btn--soft btn--sm" onClick={reset}>
          <RotateCcw size={13} /> Reset
        </button>
        {passed && (
          <span className="chip chip--mint">
            <Check size={11} /> {project.successMessage}
          </span>
        )}
      </div>
    </section>
  );
}
