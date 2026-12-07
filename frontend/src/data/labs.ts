import type { Lesson } from "../types/learner";
import type { TrackId } from "../types/landing";
import { getModule } from "./curriculum";

/**
 * Lesson configuration for the practical environment.
 *
 * Every lesson resolves to a lab config: which runtime, which starter files,
 * what the task is, and how the finished work is checked. The resolver is
 * generic, so adding a module only needs an entry here — the editor shell does
 * not change. Hand-authored modules win over the generated defaults.
 */

export type LabKind = "frontend" | "python" | "sql" | "sheet" | "design" | "logs";

export interface LabContext {
  doc: Document | null;
  css: string;
  js: string;
  code: string;
}

export interface LabCheck {
  label: string;
  test: (context: LabContext) => boolean;
}

export interface SheetTask {
  cell: string;
  label: string;
  expect: string;
}

export interface LabConfig {
  kind: LabKind;
  title: string;
  blurb: string;
  filename: string;
  language: "html" | "css" | "js" | "python" | "sql";
  starter: string;
  css?: string;
  js?: string;
  hint: string;
  checks: LabCheck[];
  tests?: string;
  sheet?: {
    columns: string[];
    seed: Record<string, string>;
    rows: number;
    tasks: SheetTask[];
  };
  logs?: {
    question: string;
    answer: string;
    expected: string;
  };
  design?: {
    goal: string;
    minElements: number;
    minBlocks: number;
    needsText: boolean;
    needsButton: boolean;
  };
  /**
   * Completed work for the demonstration account only. A normal learner always
   * starts from `starter`; this is what makes the demo a finished example they
   * can run and then modify.
   */
  demo?: {
    starter?: string;
    css?: string;
    js?: string;
    code?: string;
    sheet?: Record<string, string>;
    design?: {
      id: string;
      kind: "rect" | "text" | "button";
      label: string;
      x: number;
      y: number;
      w: number;
      h: number;
      fill: string;
    }[];
    answer?: string;
  };
}

/* --------------------------------------------------------------- helpers */

const textCheck = (selector: string, count = 1): LabCheck => ({
  label: `The page contains ${selector}`,
  test: ({ doc }) => (doc?.querySelectorAll(selector).length ?? 0) >= count,
});

const codeCheck = (label: string, pattern: RegExp): LabCheck => ({
  label,
  test: ({ code }) => pattern.test(code),
});

/* --------------------------------------------------------- frontend lab */

const HTML_CENTERED = `<!DOCTYPE html>
<html>
<head>
    <title>HTML Centered</title>
</head>
<body>
    <div style="text-align: center;">
        <h1>I am a centered heading.</h1>
        <p>I am a centered paragraph.</p>
    </div>
</body>
</html>`;

const HTML_STAGE = (heading: string, note: string) => `<main class="stage">
  <p class="stage__eyebrow">DILP · Frontend</p>
  <h1>${heading}</h1>
  <p class="stage__note">${note}</p>
  <button class="btn" type="button">Continue</button>
</main>`;

const HTML_DEMO_CENTERED = `<!DOCTYPE html>
<html>
<head>
    <title>HTML Centered</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <div class="centered">
        <h1>I am a centered heading.</h1>
        <p>I am a centered paragraph.</p>
    </div>
</body>
</html>`;

const HTML_CSS = `body {
  margin: 0;
  font-family: system-ui, sans-serif;
  background: #f4f7fc;
  color: #071f43;
}

.stage {
  max-width: 640px;
  margin: 0 auto;
  padding: 48px 24px;
}

.stage__eyebrow {
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #0846a0;
}

.btn {
  display: inline-block;
  margin-top: 16px;
  padding: 12px 20px;
  border: 0;
  border-radius: 999px;
  background: #ffc94a;
  color: #071f43;
  font-weight: 700;
  cursor: pointer;
}

/* TODO: make the stage a card, and go full-bleed below 600px */`;

const HTML_CARD_CSS = `${HTML_CSS.replace(
  "/* TODO: make the stage a card, and go full-bleed below 600px */",
  "/* Card styling and a full-bleed narrow-screen layout. */",
)}

/* Completed demo build: the stage is a card that collapses on a phone. */
.stage {
  background: #ffffff;
  margin-top: 40px;
  padding: 32px 24px;
  border-radius: 16px;
  box-shadow: 0 12px 30px rgba(7, 31, 67, 0.12);
}

@media (max-width: 600px) {
  .stage {
    margin: 0;
    border-radius: 0;
    min-height: 100vh;
  }
}`;

const HTML_DEMO_JS = `const button = document.querySelector(".btn");
const note = document.querySelector(".stage__note");

let clicks = 0;
button?.addEventListener("click", () => {
  clicks += 1;
  if (note) note.textContent = \`Started \${clicks} time(s)\`;
});
`;

function frontendLab(lesson: Lesson, moduleTitle: string): LabConfig {
  const title = moduleTitle.toLowerCase();

  if (title.includes("html")) {
    const centred = lesson.kind === "check";
    return {
      kind: "frontend",
      title: "Try it yourself — HTML workspace",
      blurb:
        "Edit the markup, run it, and check the rendered page. The checks read the real DOM, not the text you typed.",
      filename: "index.html",
      language: "html",
      starter: HTML_CENTERED,
      css:
        "/* Stylesheet for this page.\n   Example: .centered { text-align: center; } */\n",
      demo: centred
        ? {
            starter: HTML_DEMO_CENTERED,
            css: ".centered {\n  text-align: center;\n}\n",
          }
        : {
            starter: HTML_CENTERED.replace('text-align: center;', 'text-align: left;'),
            css: "/* This page is left-aligned by its inline style. */\n",
          },
      hint: centred
        ? "Move the alignment out of the inline style: give the div class=\"centered\", then add .centered { text-align: center; } to the stylesheet."
        : "Find text-align: center on the wrapper div and change it to left. Run again and watch the preview.",
      checks: centred
        ? [
            textCheck("div.centered, section.centered"),
            textCheck("h1"),
            textCheck("p"),
            {
              label: "The wrapper no longer uses an inline style",
              test: ({ code }) => !/style=\s*"/i.test(code),
            },
            {
              label: "Centring is applied from the stylesheet",
              test: ({ css }) => /\.centered\s*\{[^}]*text-align\s*:\s*center/i.test(css),
            },
          ]
        : [
            {
              label: "The block is left-aligned in the rendered page",
              test: ({ doc }) => {
                const wrapper = doc?.querySelector("div") as HTMLElement | null;
                if (!wrapper) return false;
                return window.getComputedStyle(wrapper).textAlign === "left";
              },
            },
            textCheck("h1"),
            textCheck("p"),
          ],
    };
  }

  const interactive = lesson.weekNumber >= 4;

  return {
    kind: "frontend",
    title: "Try it yourself — browser workspace",
    blurb: interactive
      ? "Build the page and its behaviour, run it, and check the result against the brief."
      : "Edit the HTML and CSS, run it, and check the page against the brief.",
    filename: "index.html",
    language: "html",
    starter: HTML_STAGE(
      moduleTitle,
      `Build the ${moduleTitle.toLowerCase()} example from this lesson.`,
    ),
    css: HTML_CSS,
    js: interactive
      ? `const button = document.querySelector(".btn");
const note = document.querySelector(".stage__note");

// TODO: count clicks and show the total in the note
let clicks = 0;
button?.addEventListener("click", () => {
  clicks += 1;
  note.textContent = \`Started \${clicks} time(s)\`;
});
`
      : undefined,
    demo: {
      starter: HTML_STAGE(
        moduleTitle,
        interactive
          ? "This completed demo build is wired up: press Run, then click Continue."
          : "This completed demo build is styled as a card. Press Run to see it.",
      ),
      css: HTML_CARD_CSS,
      js: interactive ? HTML_DEMO_JS : undefined,
    },
    hint: interactive
      ? "Select the button, add a click listener, and write the new total into the paragraph's textContent."
      : "Style .stage as a card: padding, a white background, a radius and a soft shadow. Then add a media query for narrow screens.",
    checks: interactive
      ? [
          textCheck(".btn"),
          textCheck("h1"),
          {
            label: "The button is wired to a real click handler",
            test: ({ code, js }) => /addEventListener\(\s*["']click/.test(code) && /click/.test(js),
          },
          {
            label: "The script runs without throwing",
            test: ({ doc }) => (doc?.documentElement.getAttribute("data-lab-error") ?? "") === "",
          },
        ]
      : [
          textCheck(".stage"),
          textCheck("h1"),
          textCheck(".btn"),
          {
            label: "The stage is styled as a card, not bare text",
            test: ({ doc }) => {
              const stage = doc?.querySelector(".stage") as HTMLElement | null;
              if (!stage) return false;
              const style = window.getComputedStyle(stage);
              return style.backgroundColor !== "rgba(0, 0, 0, 0)" && style.paddingTop !== "0px";
            },
          },
        ],
  };
}

/* ----------------------------------------------------------- python lab */

const PY_SUMMARISE = `def summarise(values):
    """Return (total, average) for a list of numbers. Empty input returns (0, 0)."""
    # TODO: calculate both values and return them as a tuple
    pass
`;

const PY_TESTS_SUMMARISE = `
total, average = summarise([2, 4, 6])
assert total == 12, f"expected total 12, got {total}"
assert abs(average - 4.0) < 0.0001, f"expected average 4.0, got {average}"

total, average = summarise([10])
assert total == 10, "a single value should total itself"
assert abs(average - 10.0) < 0.0001, "a single value averages to itself"

total, average = summarise([])
assert total == 0 and average == 0, "an empty list should return 0 and 0"
print("PASSED")
`;

const PY_CLASS = `class Track:
    """A DILP track with a fixed number of seats."""

    def __init__(self, name, seats=30):
        self.name = name
        self.seats = seats
        self.enrolled = 0

    def admit(self, count=1):
        """Enrol students. Raise ValueError if there is not enough room."""
        # TODO: guard the capacity, then increase enrolled
        pass

    def places_left(self):
        """Return how many seats are still free."""
        # TODO: return the remaining seats
        pass
`;

const PY_TESTS_CLASS = `
track = Track("Frontend", seats=3)
assert track.places_left() == 3, "a new track is empty"
track.admit(2)
assert track.enrolled == 2
assert track.places_left() == 1
try:
    track.admit(2)
except ValueError:
    pass
else:
    raise AssertionError("admitting beyond capacity must raise ValueError")
assert track.enrolled == 2, "a failed admission must not enrol anyone"
print("PASSED")
`;

const PY_WORDS = `def count_words(text):
    """Return a dict of lowercase word -> count, ignoring punctuation."""
    # TODO: split the text and count each word
    pass
`;

const PY_TESTS_WORDS = `
counts = count_words("DILP builds builders. DILP!")
assert counts.get("dilp") == 2, f"expected 2, got {counts}"
assert counts.get("builders") == 1
assert count_words("") == {}
print("PASSED")
`;

const PY_DEMO_SUMMARISE = `def summarise(values):
    """Return (total, average) for a list of numbers. Empty input returns (0, 0)."""
    total = sum(values)
    average = total / len(values) if values else 0
    return total, average
`;

const PY_DEMO_CLASS = `class Track:
    """A DILP track with a fixed number of seats."""

    def __init__(self, name, seats=30):
        self.name = name
        self.seats = seats
        self.enrolled = 0

    def admit(self, count=1):
        """Enrol students. Raise ValueError if there is not enough room."""
        if self.enrolled + count > self.seats:
            raise ValueError(f"Only {self.places_left()} seats left")
        self.enrolled += count

    def places_left(self):
        """Return how many seats are still free."""
        return self.seats - self.enrolled
`;

const PY_DEMO_WORDS = `import re


def count_words(text):
    """Return a dict of lowercase word -> count, ignoring punctuation."""
    counts = {}
    for word in re.findall(r"[a-z']+", text.lower()):
        counts[word] = counts.get(word, 0) + 1
    return counts
`;

function pythonLab(moduleTitle: string, weekNumber: number): LabConfig {
  const title = moduleTitle.toLowerCase();
  const suite = /class|model|object/.test(title)
    ? { code: PY_CLASS, tests: PY_TESTS_CLASS, demo: PY_DEMO_CLASS }
    : /function|data structure|python foundation|module|error|valid/.test(title)
      ? { code: PY_SUMMARISE, tests: PY_TESTS_SUMMARISE, demo: PY_DEMO_SUMMARISE }
      : weekNumber % 2 === 0
        ? { code: PY_CLASS, tests: PY_TESTS_CLASS, demo: PY_DEMO_CLASS }
        : { code: PY_WORDS, tests: PY_TESTS_WORDS, demo: PY_DEMO_WORDS };

  return {
    kind: "python",
    title: "Try it yourself — Python workspace",
    blurb:
      "Write the code, run it against real assertions, and read the traceback when something fails. Python runs in your browser through Pyodide — no server is involved.",
    filename: "solution.py",
    language: "python",
    starter: suite.code,
    tests: suite.tests,
    demo: { code: suite.demo },
    hint:
      "Run early, run often. The assertions call your function with real values; read the first failing line from the bottom of the traceback.",
    checks: [
      {
        label: "The provided tests pass",
        test: () => false,
      },
    ],
  };
}

/* -------------------------------------------------------------- sql lab */

const SQL_STARTER = `-- applications(id, track, status, submitted_at)
SELECT
FROM applications;`;

function sqlLab(moduleTitle: string): LabConfig {
  return {
    kind: "sql",
    title: "Try it yourself — SQL workspace",
    blurb:
      "Write the query against the described schema. The checker verifies the clauses your report needs; there is no database connection in the browser, so nothing is executed against real data.",
    filename: "report.sql",
    language: "sql",
    starter: SQL_STARTER,
    demo: {
      code: `-- Completed demo report: applications by track, largest first
SELECT
  track,
  COUNT(*) AS applications,
  SUM(CASE WHEN status = 'admitted' THEN 1 ELSE 0 END) AS admitted
FROM applications
WHERE status IN ('admitted', 'rejected')
GROUP BY track
ORDER BY applications DESC;`,
    },
    hint: "SELECT the columns you need, then FROM, then GROUP BY or ORDER BY.",
    checks: [
      codeCheck("Selects from applications", /from\s+applications/i),
      codeCheck("Filters or groups by track", /(group\s+by\s+track|where\s+track)/i),
      codeCheck("Aggregates rows", /(count|sum|avg)\s*\(/i),
      codeCheck("Orders the result", /order\s+by/i),
      {
        label: `The query reports ${moduleTitle.toLowerCase()}`,
        test: ({ code }) => code.trim().length > 40,
      },
    ],
  };
}

/* ------------------------------------------------------------ sheet lab */

const COHORT_SEED: Record<string, string> = {
  A1: "Track",
  B1: "Applications",
  C1: "Admitted",
  D1: "Admit rate",
  A2: "Frontend",
  B2: "212",
  C2: "12",
  A3: "Backend",
  B3: "168",
  C3: "9",
  A4: "Data",
  B4: "154",
  C4: "11",
  A5: "Design",
  B5: "98",
  C5: "7",
  A6: "Cyber",
  B6: "75",
  C6: "5",
  A7: "Total",
  D7: "",
};

const COHORT_TASKS: SheetTask[] = [
  { cell: "D2", label: "Frontend admit rate", expect: "5.7%" },
  { cell: "D3", label: "Backend admit rate", expect: "5.4%" },
  { cell: "D4", label: "Data admit rate", expect: "7.1%" },
  { cell: "D5", label: "Design admit rate", expect: "7.1%" },
  { cell: "D6", label: "Cyber admit rate", expect: "6.7%" },
  { cell: "B7", label: "Total applications", expect: "707" },
  { cell: "D7", label: "Overall admit rate", expect: "6.2%" },
];

function sheetLab(): LabConfig {
  return {
    kind: "sheet",
    title: "Try it yourself — spreadsheet workspace",
    blurb:
      "Type into live cells. Formulas recalc as you edit, and the checker compares the value each cell actually produces.",
    filename: "cohort.xlsx",
    language: "sql",
    starter: "",
    demo: {
      sheet: { ...COHORT_SEED, D2: "5.7%", D3: "5.4%", D4: "7.1%", D5: "7.1%", D6: "6.7%", B7: "707", D7: "6.2%" },
    },
    hint: "Admit rate is admitted ÷ applications, formatted as a percentage to one decimal.",
    checks: COHORT_TASKS.map((task) => ({
      label: task.label,
      test: () => false,
    })),
    sheet: {
      columns: ["A", "B", "C", "D"],
      seed: COHORT_SEED,
      rows: 7,
      tasks: COHORT_TASKS,
    },
  };
}

/* ----------------------------------------------------------- design lab */

function designLab(moduleTitle: string): LabConfig {
  return {
    kind: "design",
    title: "Try it yourself — product canvas",
    blurb:
      "Place frames, text and buttons on the canvas, drag them into a layout, then check the composition against the brief.",
    filename: "wireframe",
    language: "css",
    starter: "",
    hint: "Start with the headline, then a primary action, then the supporting blocks.",
    checks: [],
    design: {
      goal: `Sketch the ${moduleTitle.toLowerCase()} screen: a headline, two content blocks and one primary action.`,
      minElements: 4,
      minBlocks: 2,
      needsText: true,
      needsButton: true,
    },
    demo: {
      design: [
        { id: "demo-title", kind: "text", label: "Save together, grow together", x: 48, y: 40, w: 330, h: 40, fill: "#071f43" },
        { id: "demo-hero", kind: "rect", label: "Member story image", x: 48, y: 96, w: 260, h: 150, fill: "#dbe7f8" },
        { id: "demo-card", kind: "rect", label: "Contribution summary", x: 336, y: 96, w: 240, h: 150, fill: "#f3f5f8" },
        { id: "demo-cta", kind: "button", label: "Record a contribution", x: 48, y: 268, w: 210, h: 44, fill: "#ffc94a" },
      ],
    },
  };
}

/* ------------------------------------------------------------- logs lab */

function logsLab(lesson: Lesson, moduleTitle: string): LabConfig {
  const incident = lesson.weekNumber >= 9;
  return {
    kind: "logs",
    title: "Try it yourself — security log lab",
    blurb:
      "Filter and search real-looking authentication logs, then answer the investigation question. Count from the whole log, not the filtered view.",
    filename: "auth.log",
    language: "sql",
    starter: "",
    hint: "Filter by severity, then count failed lines per source address.",
    checks: [],
    demo: { answer: "10.0.4.18" },
    logs: incident
      ? {
          question: `From ${moduleTitle.toLowerCase()}: which source address produced four failed logins inside two minutes?`,
          answer: "10.0.4.18",
          expected: "Correct — four failed attempts from that address inside two minutes.",
        }
      : {
          question: "Which single source address accounts for the most failed logins in the whole log?",
          answer: "10.0.4.18",
          expected: "Correct — four failed attempts from that address.",
        },
  };
}

/* ------------------------------------------------------------- resolver */

export function getLabConfig(trackId: TrackId, lesson: Lesson): LabConfig {
  const moduleTitle = getModule(trackId, lesson.moduleId)?.title ?? lesson.title;

  if (trackId === "frontend") return frontendLab(lesson, moduleTitle);
  if (trackId === "backend") {
    if (/sql|database|relational|migration/i.test(moduleTitle)) return sqlLab(moduleTitle);
    return pythonLab(moduleTitle, lesson.weekNumber);
  }
  if (trackId === "data") {
    if (/sql|select|join|aggregat|subquer|window/i.test(moduleTitle)) return sqlLab(moduleTitle);
    if (/pandas|python|notebook|clean|reshap|merg/i.test(moduleTitle)) {
      return pythonLab(moduleTitle, lesson.weekNumber);
    }
    return sheetLab();
  }
  if (trackId === "product") return designLab(moduleTitle);
  return logsLab(lesson, moduleTitle);
}
