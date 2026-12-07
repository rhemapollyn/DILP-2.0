import { useState } from "react";
import { Code2, Eye, Play, Plus, Send, Terminal } from "lucide-react";

import type { Project } from "../../types/learner";

const starterHtml = `<main class="page">
  <h1>Your project headline</h1>
  <p>One sentence on the problem you are solving.</p>
  <a class="cta" href="#">Try it</a>
</main>

<style>
  body { font-family: system-ui, sans-serif; padding: 32px; }
  .page { max-width: 520px; margin: 0 auto; }
  h1 { color: #0846a0; }
  .cta { display: inline-block; padding: 12px 22px; border-radius: 14px;
         background: #ffc94a; color: #071f43; font-weight: 700; text-decoration: none; }
</style>`;

const dataset = [
  ["Frontend", "212", "12", "5.7%"],
  ["Backend", "168", "9", "5.4%"],
  ["Data", "154", "11", "7.1%"],
  ["Design", "98", "7", "7.1%"],
  ["Cyber", "75", "5", "6.7%"],
];

function FrontendWorkspace() {
  const [code, setCode] = useState(starterHtml);
  const [view, setView] = useState<"code" | "preview">("code");

  return (
    <div className="workspace">
      <div className="workspace__tabs">
        <button type="button" className={view === "code" ? "is-active" : ""} onClick={() => setView("code")}>
          <Code2 size={14} /> Editor
        </button>
        <button
          type="button"
          className={view === "preview" ? "is-active" : ""}
          onClick={() => setView("preview")}
        >
          <Eye size={14} /> Live preview
        </button>
      </div>
      {view === "code" ? (
        <textarea
          className="workspace__editor"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          spellCheck={false}
          aria-label="HTML editor"
          rows={16}
        />
      ) : (
        <iframe className="workspace__preview" title="Project preview" sandbox="" srcDoc={code} />
      )}
      <p className="workspace__hint">
        The preview is sandboxed: scripts do not run, so build the markup and styles first.
      </p>
    </div>
  );
}

function BackendWorkspace() {
  const [code, setCode] = useState(`@app.get("/tracks/{track_id}")
def get_track(track_id: int) -> Track:
    for track in tracks:
        if track.id == track_id:
            return track
    raise HTTPException(status_code=404, detail="Track not found")`);
  const [method, setMethod] = useState("GET");
  const [path, setPath] = useState("/tracks/1");
  const [response, setResponse] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const send = () => {
    setSending(true);
    window.setTimeout(() => {
      setResponse(
        JSON.stringify(
          path.includes("999")
            ? { detail: "Track not found" }
            : { id: 1, name: "Frontend Development" },
          null,
          2,
        ),
      );
      setSending(false);
    }, 420);
  };

  return (
    <div className="workspace">
      <textarea
        className="workspace__editor"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        spellCheck={false}
        aria-label="Python editor"
        rows={14}
      />
      <div className="api-console">
        <div className="api-console__bar">
          <select value={method} onChange={(event) => setMethod(event.target.value)} aria-label="HTTP method">
            <option>GET</option>
            <option>POST</option>
          </select>
          <input value={path} onChange={(event) => setPath(event.target.value)} aria-label="Request path" />
          <button type="button" className="btn btn--sm" onClick={send} disabled={sending}>
            <Send size={13} /> {sending ? "Sending…" : "Send"}
          </button>
        </div>
        <pre className="api-console__out">
          {response ?? "// Send a request to see the simulated response"}
        </pre>
      </div>
    </div>
  );
}

function DataWorkspace() {
  const [query, setQuery] = useState(
    "SELECT track, COUNT(*) AS applications\nFROM applications\nGROUP BY track\nORDER BY applications DESC;",
  );
  const [ran, setRan] = useState(false);

  return (
    <div className="workspace">
      <div className="workspace__dataset">
        <div className="workspace__dataset-head">
          <strong>applications.csv</strong>
          <span>5 rows · 4 columns · sample</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Track</th>
              <th>Applications</th>
              <th>Admitted</th>
              <th>Admit rate</th>
            </tr>
          </thead>
          <tbody>
            {dataset.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, index) => (
                  <td key={index}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <textarea
        className="workspace__editor"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setRan(false);
        }}
        spellCheck={false}
        aria-label="SQL console"
        rows={6}
      />
      <button type="button" className="btn btn--sm btn--soft" onClick={() => setRan(true)}>
        <Play size={13} /> Run query
      </button>
      {ran && (
        <div className="workspace__result">
          <table>
            <thead>
              <tr>
                <th>track</th>
                <th>applications</th>
              </tr>
            </thead>
            <tbody>
              {dataset
                .map((row) => [row[0], row[1]])
                .sort((a, b) => Number(b[1]) - Number(a[1]))
                .map((row) => (
                  <tr key={row[0]}>
                    <td>{row[0]}</td>
                    <td>{row[1]}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ProductWorkspace() {
  const [notes, setNotes] = useState(
    "3 applicants interviewed. All five cards look the same at a glance; nobody could explain what 'Product Design' involves day to day.",
  );
  const [screens, setScreens] = useState(["Track picker — compare view", "Track detail — day in the life", "Confirmation"]);
  const [figma, setFigma] = useState("");

  return (
    <div className="workspace">
      <label className="workspace__field">
        <span>Research notes</span>
        <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={5} />
      </label>
      <div className="workspace__frames">
        {screens.map((screen, index) => (
          <div className="wire" key={index}>
            <div className="wire__bar">
              <span />
              <span />
            </div>
            <input
              value={screen}
              aria-label={`Frame ${index + 1} name`}
              onChange={(event) =>
                setScreens((current) => current.map((item, i) => (i === index ? event.target.value : item)))
              }
            />
            <div className="wire__blocks">
              <span />
              <span />
              <span />
            </div>
          </div>
        ))}
        <button
          type="button"
          className="wire wire--add"
          onClick={() => setScreens((current) => [...current, `New frame ${current.length + 1}`])}
        >
          <Plus size={18} /> Add frame
        </button>
      </div>
      <label className="workspace__field">
        <span>Figma prototype link</span>
        <input
          value={figma}
          onChange={(event) => setFigma(event.target.value)}
          placeholder="https://figma.com/proto/…"
        />
      </label>
    </div>
  );
}

function CyberWorkspace() {
  const [command, setCommand] = useState("nmap -sV -p 22,80,443 lab.internal.example");
  const [log, setLog] = useState<string[]>([
    "# Authorised lab environment — ticket SEC-118",
    "$ scope --check",
    "Scope OK: 10.10.4.0/24 · no production hosts",
  ]);
  const [report, setReport] = useState("");

  const run = () => {
    if (!command.trim()) return;
    setLog((current) => [
      ...current,
      `$ ${command}`,
      "22/tcp  open  ssh     OpenSSH 8.9",
      "80/tcp  open  http    nginx 1.18.0 (no HSTS header)",
      "443/tcp open  ssl/http nginx 1.18.0",
    ]);
    setCommand("");
  };

  return (
    <div className="workspace">
      <div className="terminal">
        <div className="terminal__bar">
          <Terminal size={14} /> lab-shell
        </div>
        <pre className="terminal__log">{log.join("\n")}</pre>
        <div className="terminal__input">
          <span>$</span>
          <input
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") run();
            }}
            aria-label="Lab command"
            placeholder="Type a command and press Enter"
          />
        </div>
      </div>
      <label className="workspace__field">
        <span>Finding and recommendation</span>
        <textarea
          value={report}
          onChange={(event) => setReport(event.target.value)}
          rows={5}
          placeholder="What did you find, how bad is it, and what should be fixed first?"
        />
      </label>
    </div>
  );
}

export function ProjectWorkspace({ project }: { project: Project }) {
  return (
    <section className="panel workspace-panel">
      <div className="panel__head">
        <div>
          <h2>Workspace</h2>
          <p>Built for the {project.trackId} track</p>
        </div>
        <span className="chip chip--navy">Saved locally</span>
      </div>

      {project.trackId === "frontend" && <FrontendWorkspace />}
      {project.trackId === "backend" && <BackendWorkspace />}
      {project.trackId === "data" && <DataWorkspace />}
      {project.trackId === "product" && <ProductWorkspace />}
      {project.trackId === "cyber" && <CyberWorkspace />}
    </section>
  );
}
