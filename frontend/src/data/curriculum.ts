import type {
  LearningModule,
  Lesson,
  LessonBlock,
  LessonKind,
  QuizQuestion,
  Week,
} from "../types/learner";
import type { TrackId } from "../types/landing";
import { videoFor } from "./videos";

/* ------------------------------------------------------------------ plans */

interface WeekPlan {
  theme: string;
  focus: string;
  modules: [string, string];
  practice: [string, string];
}

const weekPlans: Record<TrackId, WeekPlan[]> = {
  frontend: [
    { theme: "The web platform", focus: "How browsers turn files into pages.", modules: ["How the web works", "HTML you can trust"], practice: ["fe-html", "fe-semantics"] },
    { theme: "Styling with intent", focus: "Layout that holds up on any screen.", modules: ["CSS fundamentals", "Flexbox & Grid"], practice: ["fe-flex", "fe-responsive"] },
    { theme: "Built for every screen", focus: "Responsive and accessible by default.", modules: ["Responsive layouts", "Accessibility essentials"], practice: ["fe-responsive", "fe-a11y"] },
    { theme: "Making it interactive", focus: "JavaScript that reacts to people.", modules: ["JavaScript foundations", "Working with the DOM"], practice: ["fe-dom", "fe-quiz"] },
    { theme: "Thinking in components", focus: "Reusable pieces, predictable state.", modules: ["React components", "State & events"], practice: ["fe-react", "fe-state"] },
    { theme: "Data from the outside", focus: "Fetching, loading, failing gracefully.", modules: ["Fetching APIs", "Loading & error states"], practice: ["fe-fetch", "fe-quiz"] },
    { theme: "Real applications", focus: "Many pages, real form flows.", modules: ["Routing and pages", "Forms & validation"], practice: ["fe-router", "fe-forms"] },
    { theme: "Systems and polish", focus: "Consistency and motion with purpose.", modules: ["Design systems in code", "Motion that guides"], practice: ["fe-tokens", "fe-motion"] },
    { theme: "Fast and correct", focus: "Performance budgets and testing.", modules: ["Web performance", "Testing interfaces"], practice: ["fe-perf", "fe-test"] },
    { theme: "Shipping as a team", focus: "Access control and collaboration.", modules: ["Auth and protected routes", "Git workflow for teams"], practice: ["fe-auth", "fe-git"] },
    { theme: "Capstone build", focus: "Two focused build sprints.", modules: ["Capstone sprint one", "Capstone sprint two"], practice: ["fe-capstone", "fe-capstone-two"] },
    { theme: "Show your work", focus: "Portfolio, story and interviews.", modules: ["Portfolio storytelling", "Interview readiness"], practice: ["fe-portfolio", "fe-interview"] },
  ],
  backend: [
    { theme: "How servers think", focus: "Requests, responses and Python.", modules: ["HTTP and the request lifecycle", "Python foundations"], practice: ["be-http", "be-python"] },
    { theme: "Shaping data", focus: "Structures that survive real use.", modules: ["Data structures in Python", "Functions and modules"], practice: ["be-data", "be-functions"] },
    { theme: "Objects and errors", focus: "Models that fail clearly.", modules: ["Classes and models", "Errors and validation"], practice: ["be-classes", "be-errors"] },
    { theme: "APIs that make sense", focus: "Resources, verbs and status codes.", modules: ["REST resource design", "FastAPI fundamentals"], practice: ["be-rest", "be-fastapi"] },
    { theme: "Requests in and out", focus: "Validate what arrives, shape what leaves.", modules: ["Request models with Pydantic", "Query, pagination and filtering"], practice: ["be-pydantic", "be-query"] },
    { theme: "Database fundamentals", focus: "Tables, keys and honest queries.", modules: ["Relational modelling", "SQL you'll actually write"], practice: ["be-erd", "be-sql"] },
    { theme: "Talking to the database", focus: "Sessions, models and migrations.", modules: ["ORMs and sessions", "Migrations and seeding"], practice: ["be-orm", "be-migrate"] },
    { theme: "Trust and identity", focus: "Passwords, tokens and permissions.", modules: ["Authentication and hashing", "Tokens and permissions"], practice: ["be-auth", "be-tokens"] },
    { theme: "Correct by construction", focus: "Tests that catch real regressions.", modules: ["Testing services", "Error handling and logging"], practice: ["be-test", "be-logs"] },
    { theme: "Production concerns", focus: "Speed, background work and Git.", modules: ["Caching and background jobs", "Git workflow for teams"], practice: ["be-cache", "be-git"] },
    { theme: "Capstone build", focus: "Two focused build sprints.", modules: ["Capstone sprint one", "Capstone sprint two"], practice: ["be-capstone", "be-capstone-two"] },
    { theme: "Deploy and defend", focus: "Observability and interviews.", modules: ["Deployment and observability", "Technical interviews"], practice: ["be-deploy", "be-interview"] },
  ],
  data: [
    { theme: "Data in the real world", focus: "Sources, quality and spreadsheets.", modules: ["Where data comes from", "Spreadsheet fluency"], practice: ["da-sources", "da-sheet"] },
    { theme: "Getting data clean", focus: "Types, gaps and duplicates.", modules: ["Cleaning messy data", "Data types and validation"], practice: ["da-clean", "da-types"] },
    { theme: "Describing what you see", focus: "Statistics and honest charts.", modules: ["Descriptive statistics", "Choosing the right chart"], practice: ["da-stats", "da-charts"] },
    { theme: "Asking questions with SQL", focus: "SELECT, filter, sort, group.", modules: ["SELECT and filtering", "Sorting and grouping"], practice: ["da-sql-basics", "da-group"] },
    { theme: "Joining the dots", focus: "Relate tables, build metrics.", modules: ["Joins across tables", "Aggregation and metrics"], practice: ["da-joins", "da-metrics"] },
    { theme: "Deeper SQL", focus: "CTEs and window functions.", modules: ["Subqueries and CTEs", "Window functions"], practice: ["da-cte", "da-window"] },
    { theme: "Python for analysts", focus: "Notebooks and pandas.", modules: ["Python and notebooks", "pandas fundamentals"], practice: ["da-python", "da-pandas"] },
    { theme: "Transforming with pandas", focus: "Clean, reshape, merge.", modules: ["Cleaning and reshaping", "Merging and grouping"], practice: ["da-reshape", "da-merge"] },
    { theme: "Visualisation", focus: "Charts and dashboards.", modules: ["Charts that tell the truth", "Dashboards and layout"], practice: ["da-viz", "da-dashboard"] },
    { theme: "From insight to decision", focus: "Story, stakeholders, ethics.", modules: ["Insight storytelling", "Stakeholders and ethics"], practice: ["da-story", "da-ethics"] },
    { theme: "Capstone analysis", focus: "Two focused analysis sprints.", modules: ["Capstone sprint one", "Capstone sprint two"], practice: ["da-capstone", "da-capstone-two"] },
    { theme: "Present your findings", focus: "Present, publish, interview.", modules: ["The analysis presentation", "Portfolio and interviews"], practice: ["da-present", "da-interview"] },
  ],
  product: [
    { theme: "Design thinking", focus: "Frames, constraints and outcomes.", modules: ["What product design is", "Framing the problem"], practice: ["pd-brief", "pd-problem"] },
    { theme: "Understanding people", focus: "Ask better questions.", modules: ["Research methods", "Interviewing users"], practice: ["pd-research", "pd-interview"] },
    { theme: "Synthesis", focus: "Turn transcripts into insight.", modules: ["Personas", "Journey maps"], practice: ["pd-persona", "pd-journey"] },
    { theme: "Structure", focus: "Architecture and flows.", modules: ["Information architecture", "User flows"], practice: ["pd-ia", "pd-flows"] },
    { theme: "Sketching solutions", focus: "Volume before polish.", modules: ["Low-fidelity wireframes", "Rapid ideation"], practice: ["pd-wireframe", "pd-ideate"] },
    { theme: "Visual craft", focus: "Type, colour, spacing, hierarchy.", modules: ["Type, colour and spacing", "Layout and hierarchy"], practice: ["pd-visual", "pd-layout"] },
    { theme: "Prototyping", focus: "Components and clickable flows.", modules: ["Figma components", "Interactive prototypes"], practice: ["pd-components", "pd-proto"] },
    { theme: "Testing with people", focus: "Plan, run, synthesise.", modules: ["Usability test planning", "Running and synthesising tests"], practice: ["pd-test-plan", "pd-test-run"] },
    { theme: "Systems", focus: "Tokens and inclusive design.", modules: ["Design systems and tokens", "Accessibility in design"], practice: ["pd-tokens", "pd-a11y"] },
    { theme: "Working with engineers", focus: "Handoff and critique.", modules: ["Handoff and specs", "Design critique"], practice: ["pd-handoff", "pd-critique"] },
    { theme: "Capstone product", focus: "Two focused design sprints.", modules: ["Capstone sprint one", "Capstone sprint two"], practice: ["pd-capstone", "pd-capstone-two"] },
    { theme: "Case studies", focus: "Write it up, present it.", modules: ["Writing the case study", "Presenting your work"], practice: ["pd-case", "pd-present"] },
  ],
  cyber: [
    { theme: "Security mindset", focus: "Think like an attacker, act like a defender.", modules: ["The attacker's view", "CIA triad and risk"], practice: ["cy-mindset", "cy-cia"] },
    { theme: "How networks work", focus: "Packets, ports and DNS.", modules: ["Packets, ports and protocols", "DNS and web traffic"], practice: ["cy-network", "cy-dns"] },
    { theme: "Systems and hardening", focus: "Baselines and patching.", modules: ["Operating system basics", "Patching and configuration"], practice: ["cy-os", "cy-patch"] },
    { theme: "Identity and access", focus: "Accounts, MFA, least privilege.", modules: ["Accounts and passwords", "MFA and least privilege"], practice: ["cy-auth", "cy-mfa"] },
    { theme: "Common attacks", focus: "Phishing and ransomware.", modules: ["Phishing and social engineering", "Malware and ransomware"], practice: ["cy-phish", "cy-malware"] },
    { theme: "Web application risk", focus: "OWASP and input handling.", modules: ["The OWASP Top 10", "Input handling and injection"], practice: ["cy-owasp", "cy-injection"] },
    { theme: "Assessing risk", focus: "Model threats, score risk.", modules: ["Threat modelling", "Risk registers and scoring"], practice: ["cy-threat", "cy-risk"] },
    { theme: "Authorised testing", focus: "Scope, rules, lab recon.", modules: ["Scoping and rules of engagement", "Reconnaissance in a lab"], practice: ["cy-scope", "cy-recon"] },
    { theme: "Detect and respond", focus: "Logs and incident stages.", modules: ["Logs and monitoring", "Incident response stages"], practice: ["cy-logs", "cy-incident"] },
    { theme: "Security as a practice", focus: "Policy, people, recovery.", modules: ["Policies and awareness", "Backups and recovery"], practice: ["cy-policy", "cy-backup"] },
    { theme: "Capstone assessment", focus: "Two focused assessment sprints.", modules: ["Capstone sprint one", "Capstone sprint two"], practice: ["cy-capstone", "cy-capstone-two"] },
    { theme: "The professional report", focus: "Write and present findings.", modules: ["Writing findings clearly", "Presenting to leadership"], practice: ["cy-report", "cy-briefing"] },
  ],
};

/* ------------------------------------------------------------------ voice */

interface Voice {
  tool: string;
  outcome: string;
  snippet: { filename: string; language: string; code: string }[];
  workplace: string;
}

const voices: Record<TrackId, Voice> = {
  frontend: {
    tool: "a browser, a code editor and the browser dev tools",
    outcome: "a responsive, accessible page a real person can complete a task on",
    snippet: [
      {
        filename: "index.html",
        language: "html",
        code: `<main class="hero">
  <h1>Digital Innovation &amp; Leadership</h1>
  <p>Twelve weeks. Five tracks. One cohort.</p>
  <a class="btn" href="/choose-track">Choose your track</a>
</main>`,
      },
      {
        filename: "tracks.css",
        language: "css",
        code: `.track-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 24px;
}

@media (max-width: 600px) {
  .track-grid { grid-template-columns: 1fr; }
}`,
      },
      {
        filename: "tracks.js",
        language: "js",
        code: `async function loadTracks() {
  const response = await fetch("/api/tracks");
  if (!response.ok) {
    throw new Error(\`Request failed: \${response.status}\`);
  }
  return response.json();
}`,
      },
    ],
    workplace: "Frontend teams review each other's pull requests and test on real devices before shipping.",
  },
  backend: {
    tool: "a terminal, a Python environment and an HTTP client",
    outcome: "an API that stores data safely and fails with a clear, useful error",
    snippet: [
      {
        filename: "app/main.py",
        language: "python",
        code: `from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()

class Track(BaseModel):
    id: int
    name: str
    seats: int = 30

tracks: list[Track] = []

@app.post("/tracks", status_code=201)
def create_track(track: Track) -> Track:
    if any(t.id == track.id for t in tracks):
        raise HTTPException(status_code=409, detail="Track already exists")
    tracks.append(track)
    return track`,
      },
      {
        filename: "models.py",
        language: "python",
        code: `class Application(Base):
    __tablename__ = "applications"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(unique=True, index=True)
    track_id: Mapped[int] = mapped_column(ForeignKey("tracks.id"))
    submitted_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)`,
      },
      {
        filename: "test_tracks.py",
        language: "python",
        code: `def test_duplicate_track_returns_conflict(client):
    client.post("/tracks", json={"id": 1, "name": "Data"})
    response = client.post("/tracks", json={"id": 1, "name": "Data"})

    assert response.status_code == 409
    assert response.json()["detail"] == "Track already exists"`,
      },
    ],
    workplace: "Backend teams pair on schema changes, write tests before refactors and review each other's migrations.",
  },
  data: {
    tool: "a spreadsheet, a SQL console and a notebook",
    outcome: "a defensible answer, backed by a query or chart someone else can reproduce",
    snippet: [
      {
        filename: "applications.sql",
        language: "sql",
        code: `SELECT track,
       COUNT(*)             AS applications,
       ROUND(AVG(score), 1) AS avg_score
FROM applications
WHERE submitted_at >= DATE '2026-01-01'
GROUP BY track
ORDER BY applications DESC;`,
      },
      {
        filename: "clean.py",
        language: "python",
        code: `import pandas as pd

df = pd.read_csv("applications.csv")
df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
df["track"] = df["track"].str.strip().str.title()
df = df.drop_duplicates(subset="email", keep="last")

print(df.isna().sum().sort_values(ascending=False).head())`,
      },
      {
        filename: "chart.py",
        language: "python",
        code: `import matplotlib.pyplot as plt

monthly = df.groupby("month")["applications"].sum()

fig, ax = plt.subplots(figsize=(8, 4))
ax.plot(monthly.index, monthly.values, marker="o", color="#0846a0")
ax.set_title("Applications per month")
ax.set_ylabel("Applications")
plt.tight_layout()`,
      },
    ],
    workplace: "Analysts publish their queries alongside their conclusions so the numbers can be checked later.",
  },
  product: {
    tool: "a notebook for research, paper for sketches and Figma for the interface",
    outcome: "a prototype you have watched a real user try, plus the reasoning behind it",
    snippet: [
      {
        filename: "wireframe.txt",
        language: "text",
        code: `+-------------------------------+
|  DILP              [Apply now]|
+-------------------------------+
|  Learn. Practise. Build.      |
|  [Choose your track]          |
|                               |
|  +-------+  +-------+  +----+ |
|  | Track |  | Track |  | ...| |
|  +-------+  +-------+  +----+ |
+-------------------------------+`,
      },
      {
        filename: "usability-plan.md",
        language: "markdown",
        code: `# Usability test plan — track picker

Goal: can a new applicant choose a track without help?
Participants: 5, mixed technical confidence
Tasks:
  1. Find the track that matches "I like working with numbers".
  2. Explain what happens after you confirm.
Success: task completed unaided in under 2 minutes`,
      },
      {
        filename: "tokens.json",
        language: "json",
        code: `{
  "color": {
    "brand": "#0846A0",
    "navy": "#071F43",
    "gold": "#FFC94A",
    "surface": "#F3F5F8"
  },
  "space": { "sm": 8, "md": 16, "lg": 24, "xl": 40 },
  "radius": { "card": 20, "pill": 999 }
}`,
      },
    ],
    workplace: "Designers share work early, critique the problem before the pixels, and document decisions for engineering.",
  },
  cyber: {
    tool: "a terminal, a lab environment and a report template",
    outcome: "a clear finding: what is exposed, how bad it is, and what to fix first",
    snippet: [
      {
        filename: "scope.md",
        language: "markdown",
        code: `# Rules of engagement — Lab 04

Authorised by: Cedars IT (ticket SEC-118)
In scope:    lab.internal.example (10.10.4.0/24)
Out of scope: production, staff devices, social engineering
Window:      Mon 09:00 – Fri 17:00
Constraint:  no denial-of-service, no data exfiltration`,
      },
      {
        filename: "recon.sh",
        language: "bash",
        code: `# Authorised lab only
nmap -sV -p 22,80,443 lab.internal.example

# Check the web server's security headers
curl -sI https://lab.internal.example | grep -i -E "strict-transport|content-security"`,
      },
      {
        filename: "auth.log",
        language: "log",
        code: `Nov 28 02:14:07 sshd[812]: Failed password for admin from 10.10.4.51 port 51422
Nov 28 02:14:09 sshd[812]: Failed password for admin from 10.10.4.51 port 51430
Nov 28 02:14:11 sshd[812]: Failed password for admin from 10.10.4.51 port 51438
Nov 28 02:15:02 sshd[815]: Accepted password for admin from 10.10.4.51 port 51491`,
      },
    ],
    workplace: "Security work is only ever done inside written authorisation, with every action logged and reported.",
  },
};

/* -------------------------------------------------------------- quiz bank */

const quizBank: Record<TrackId, QuizQuestion[]> = {
  frontend: [
    {
      id: "fe-q1",
      prompt: "Which element gives a page its main landmark for assistive technology?",
      options: ["<div>", "<main>", "<span>", "<section>"],
      answer: 1,
      explanation: "<main> marks the primary content of the page and creates a landmark screen readers can jump to.",
    },
    {
      id: "fe-q2",
      prompt: "What does `display: grid` let you control most directly?",
      options: [
        "Two-dimensional layout of rows and columns",
        "Only the colour of child elements",
        "Font loading order",
        "Which scripts run first",
      ],
      answer: 0,
      explanation: "Grid is two-dimensional: rows and columns at the same time. Flexbox is one-dimensional.",
    },
    {
      id: "fe-q3",
      prompt: "In React, what does `useState` return?",
      options: [
        "Only the current value",
        "A promise that resolves to state",
        "The current value and a function to update it",
        "A reference to the DOM node",
      ],
      answer: 2,
      explanation: "It returns a pair: the value for this render, and a setter that schedules a re-render.",
    },
    {
      id: "fe-q4",
      prompt: "If your UI only handles `loading` and `success`, which state is missing?",
      options: ["error", "hover", "authenticated", "dark mode"],
      answer: 0,
      explanation: "Requests fail. Without an error state people are left staring at a spinner.",
    },
  ],
  backend: [
    {
      id: "be-q1",
      prompt: "Which status code means the request was understood but the resource does not exist?",
      options: ["200", "301", "404", "500"],
      answer: 2,
      explanation: "404 Not Found. 500 means the server itself failed.",
    },
    {
      id: "be-q2",
      prompt: "Why hash passwords instead of encrypting them?",
      options: [
        "Hashing is faster",
        "Hashing is one-way, so a database leak does not reveal the password",
        "Hashing makes passwords shorter",
        "Hashing sends the password by email",
      ],
      answer: 1,
      explanation: "A hash cannot be reversed. With a per-user salt, stolen hashes are far less useful to an attacker.",
    },
    {
      id: "be-q3",
      prompt: "In a relational database, what does a foreign key enforce?",
      options: [
        "That the column is unique",
        "That a value references an existing row in another table",
        "That the table is encrypted",
        "That queries run faster",
      ],
      answer: 1,
      explanation: "It is a referential integrity constraint: the referenced row must exist.",
    },
    {
      id: "be-q4",
      prompt: "What is the main purpose of a database migration?",
      options: [
        "To apply a repeatable, versioned change to the schema",
        "To move the database to another provider",
        "To delete old users",
        "To compress the database",
      ],
      answer: 0,
      explanation: "Migrations keep schema changes in version control and reproducible across environments.",
    },
  ],
  data: [
    {
      id: "da-q1",
      prompt: "You want one row per customer with their total spend. Which clause do you need?",
      options: ["ORDER BY customer_id", "GROUP BY customer_id", "DISTINCT", "LIMIT 1"],
      answer: 1,
      explanation: "GROUP BY collapses rows per customer, so you can SUM the spend for each one.",
    },
    {
      id: "da-q2",
      prompt: "A column has 3% missing values. What should you check first?",
      options: [
        "Delete every row with a gap",
        "Whether the missingness is random or tied to something meaningful",
        "Fill every gap with zero",
        "Ignore it and report the totals",
      ],
      answer: 1,
      explanation: "If the gaps are systematic, filling or dropping them silently biases the whole analysis.",
    },
    {
      id: "da-q3",
      prompt: "Which chart best shows a trend over twelve months?",
      options: ["Pie chart", "Line chart", "Scatter plot", "Treemap"],
      answer: 1,
      explanation: "A line chart puts time on the x-axis and makes direction and pace easy to read.",
    },
    {
      id: "da-q4",
      prompt: "What does a LEFT JOIN keep that an INNER JOIN may drop?",
      options: [
        "Rows from the left table with no match on the right",
        "Duplicate columns",
        "Indexes",
        "Only rows that match",
      ],
      answer: 0,
      explanation: "LEFT JOIN keeps every left row, filling right-hand columns with NULL when there is no match.",
    },
  ],
  product: [
    {
      id: "pd-q1",
      prompt: "You have five interview transcripts. What is the best next step?",
      options: [
        "Pick the most interesting quote",
        "Synthesise them into themes and patterns",
        "Start designing immediately",
        "Ask the same people again",
      ],
      answer: 1,
      explanation: "Synthesis groups observations into themes so decisions rest on patterns, not one loud opinion.",
    },
    {
      id: "pd-q2",
      prompt: "What is a wireframe for?",
      options: [
        "Choosing the final colours",
        "Agreeing structure and flow before visual detail",
        "Writing production code",
        "Testing page performance",
      ],
      answer: 1,
      explanation: "Low fidelity keeps the conversation on structure and flow instead of aesthetics.",
    },
    {
      id: "pd-q3",
      prompt: "What does a usability test measure?",
      options: [
        "Whether real users can complete tasks with the design",
        "How attractive the logo is",
        "How many lines of code the page has",
        "Whether the brand colours match the guidelines",
      ],
      answer: 0,
      explanation: "You watch people attempt real tasks and record where they succeed or struggle.",
    },
    {
      id: "pd-q4",
      prompt: "Why use design tokens?",
      options: [
        "They make files larger",
        "So colour, type and spacing stay consistent across screens",
        "They replace user research",
        "They are required by Figma",
      ],
      answer: 1,
      explanation: "Tokens name design decisions once, so every screen and every engineer uses the same values.",
    },
  ],
  cyber: [
    {
      id: "cy-q1",
      prompt: "What does the principle of least privilege mean?",
      options: [
        "Give each account only the access it needs to do its job",
        "Give administrators full access to everything",
        "Remove all passwords",
        "Log in as root for speed",
      ],
      answer: 0,
      explanation: "Small permissions limit the damage an accidental mistake or a stolen account can cause.",
    },
    {
      id: "cy-q2",
      prompt: "A colleague gets an urgent email asking them to 'confirm their password'. What is this?",
      options: ["A phishing attempt", "A software update", "A firewall rule", "A backup job"],
      answer: 0,
      explanation: "Urgency plus a credential request is the classic phishing pattern. Report it, never click.",
    },
    {
      id: "cy-q3",
      prompt: "Which is the safest way to test a system you do not own?",
      options: [
        "Run tools until you find something",
        "Only with written authorisation and an agreed scope",
        "Ask a colleague to do it",
        "Test it quickly outside working hours",
      ],
      answer: 1,
      explanation: "Unauthorised testing is a crime in most jurisdictions, regardless of intent.",
    },
    {
      id: "cy-q4",
      prompt: "What is the first priority in incident response?",
      options: [
        "Contain the incident to limit damage",
        "Email the whole company",
        "Reinstall every laptop",
        "Publish a blog post",
      ],
      answer: 0,
      explanation: "Contain first, then investigate, eradicate, recover and write up what happened.",
    },
  ],
};

export function quizFor(trackId: TrackId, seed: number): QuizQuestion {
  const bank = quizBank[trackId];
  return bank[seed % bank.length];
}

/** Which bank question belongs to which module theme. */
const quizTopics: Record<TrackId, { match: RegExp; index: number }[]> = {
  frontend: [
    { match: /html|accessib/i, index: 0 },
    { match: /css|flex|grid|layout|responsive/i, index: 1 },
    { match: /react|state|component/i, index: 2 },
    { match: /fetch|api|loading|error/i, index: 3 },
  ],
  backend: [
    { match: /http|rest|api|request/i, index: 0 },
    { match: /auth|token|password|permission/i, index: 1 },
    { match: /relational|sql|database|orm|model/i, index: 2 },
    { match: /migrat|schema/i, index: 3 },
  ],
  data: [
    { match: /aggregat|group|metric|window/i, index: 0 },
    { match: /clean|missing|valid|type/i, index: 1 },
    { match: /chart|visual|dashboard|describe/i, index: 2 },
    { match: /join|subquer|cte/i, index: 3 },
  ],
  product: [
    { match: /research|interview|synthes|persona/i, index: 0 },
    { match: /wireframe|ideation|layout|structure|flow/i, index: 1 },
    { match: /test|usability/i, index: 2 },
    { match: /token|system|handoff|accessib/i, index: 3 },
  ],
  cyber: [
    { match: /identity|privilege|auth|access/i, index: 0 },
    { match: /attack|phish|social|threat/i, index: 1 },
    { match: /test|scope|authoris|vulnerab/i, index: 2 },
    { match: /incident|response|log|report/i, index: 3 },
  ],
};

/**
 * Knowledge check for one module. It uses a question written for that module
 * where one exists, and otherwise asks about the module's own objective and
 * its closest neighbours — never a topic the lesson has not taught.
 */
export function quizForModule(
  trackId: TrackId,
  moduleTitle: string,
  weekNumber: number,
  moduleNumber: number,
): QuizQuestion {
  const mapped = quizTopics[trackId].find((entry) => entry.match.test(moduleTitle));
  if (mapped) return quizBank[trackId][mapped.index];

  const neighbours = weekPlans[trackId].flatMap((plan) => plan.modules);
  const distractors = neighbours
    .filter((title) => title !== moduleTitle)
    .slice(weekNumber % 4, (weekNumber % 4) + 3)
    .map((title) => `Explain and apply ${decap(title)} in practice.`);

  const options = [`Explain and apply ${decap(moduleTitle)} in practice.`, ...distractors];
  const shift = (weekNumber + moduleNumber) % options.length;
  const rotated = [...options.slice(shift), ...options.slice(0, shift)];
  const answer = rotated.indexOf(options[0]);

  return {
    id: `${trackId}-w${weekNumber}-m${moduleNumber}-check`,
    prompt: `Which statement matches the goal of “${moduleTitle}”?`,
    options: rotated,
    answer,
    explanation: `This module asks you to understand ${decap(moduleTitle)} and then apply it in the practical workspace. The other options describe different modules.`,
  };
}

/* -------------------------------------------------------------- lesson copy */

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Lowercases the first letter but keeps acronyms such as CSS, SQL and API. */
export function decap(value: string): string {
  const first = value.split(" ")[0] ?? "";
  const isAcronym = first.length > 1 && first === first.toUpperCase();
  if (isAcronym) return value;
  return value.charAt(0).toLowerCase() + value.slice(1);
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function blocksFor(
  trackId: TrackId,
  weekNumber: number,
  moduleTitle: string,
  moduleNumber: number,
  kind: LessonKind,
): LessonBlock[] {
  const voice = voices[trackId];
  const quiz = quizForModule(trackId, moduleTitle, weekNumber, moduleNumber);
  const snippet = voice.snippet[(weekNumber + moduleNumber) % voice.snippet.length];
  const downloadName = `${slug(moduleTitle)}-cheatsheet.md`;
  const video = videoFor(trackId, weekNumber);

  if (kind === "reading") {
    return [
      {
        type: "callout",
        tone: "info",
        title: "Learning objective",
        body: `Explain ${decap(moduleTitle)} in your own words, and describe where it belongs in ${voice.outcome}.`,
      },
      {
        type: "text",
        heading: "Why this matters",
        body: `“${moduleTitle}” is not a topic you memorise — it is a decision you keep making. Every ${voice.outcome} depends on it, and getting it wrong is expensive later. In this lesson you will see what the concept is for, what it looks like in practice, and how to tell a good version from a bad one.`,
      },
      {
        type: "diagram",
        title: `${moduleTitle} at a glance`,
        caption: `How ${decap(moduleTitle)} sits inside a real ${trackId === "product" ? "design" : "project"} cycle.`,
        trackId,
      },
      {
        type: "text",
        heading: "The core idea",
        body: `Work through this with ${voice.tool}. Start by naming the outcome in one sentence, then ask what would have to be true for that outcome to hold. ${voice.workplace}`,
      },
      {
        type: "download",
        name: downloadName,
        meta: "Markdown cheat sheet · 2 pages",
        note: "Key terms, a worked example and the checklist your facilitator will use.",
      },
      {
        type: "callout",
        tone: "success",
        title: "Do this next",
        body: `Open this week's Practice Centre and complete the ${decap(moduleTitle)} activity. It takes about ten minutes and unlocks real feedback.`,
      },
    ];
  }

  if (kind === "demo") {
    return [
      {
        type: "text",
        heading: "What we're building",
        body: `A small, complete example of ${decap(moduleTitle)}. Read it before running anything: the shape matters more than the syntax.`,
      },
      {
        type: "code",
        filename: snippet.filename,
        language: snippet.language,
        code: snippet.code,
        caption: `A worked ${decap(moduleTitle)} example, trimmed for readability.`,
      },
      {
        type: "video",
        youtubeId: video.youtubeId,
        title: video.title,
        duration: video.duration,
        channel: video.channel,
        description: video.description,
        note: `A full course from ${video.channel}. Watch the chapter covering ${decap(moduleTitle)}, then come back and rebuild the worked example without pausing the video.`,
      },
      {
        type: "text",
        heading: "Read it like a reviewer",
        body: `Ask three questions of any ${decap(moduleTitle)} you see: what does this make easy, what does it make hard, and what happens when it fails? Write your answers down — that habit is what separates someone who has watched a tutorial from someone who can ship.`,
      },
      {
        type: "callout",
        tone: "warning",
        title: "Common mistake",
        body: "Copying the example without changing it. Break it deliberately: rename something, remove a line, and see what breaks. That is where the learning is.",
      },
    ];
  }

  return [
    {
      type: "reflect",
      prompt: `In two or three sentences, explain how you would apply ${decap(moduleTitle)} in a ${trackId === "product" ? "design project" : "real project"}. Be specific about the decision you would make.`,
      minChars: 60,
      model: `A strong answer names a concrete situation, the decision you would take, and the trade-off you accept. For example: "I would use ${decap(moduleTitle)} to keep the work predictable, accepting a little extra setup so that the next person can change it safely."`,
    },
    { type: "quiz", question: quiz },
    {
      type: "download",
      name: downloadName,
      meta: "Markdown recap · 1 page",
      note: "The summary, the quiz answer and a two-minute review exercise.",
    },
    {
      type: "callout",
      tone: "success",
      title: "Module complete",
      body: "Mark this lesson complete to bank your XP, then head to the Practice Centre to apply it.",
    },
  ];
}

function buildLesson(
  trackId: TrackId,
  weekNumber: number,
  moduleNumber: number,
  moduleTitle: string,
  index: number,
  kind: LessonKind,
  minutes: number,
  xp: number,
): Lesson {
  const moduleId = `${trackId}-w${weekNumber}-m${moduleNumber}`;
  const titles: Record<LessonKind, string> = {
    reading: `Understand ${decap(moduleTitle)}`,
    demo: `Walkthrough: ${moduleTitle}`,
    check: `Check your understanding`,
  };

  const objectives: Record<LessonKind, string> = {
    reading: `Describe what ${decap(moduleTitle)} is for and where it fits.`,
    demo: `Follow a worked example of ${decap(moduleTitle)} and explain each decision.`,
    check: `Prove you can apply ${decap(moduleTitle)} without notes.`,
  };

  return {
    id: `${moduleId}-l${index}`,
    moduleId,
    weekNumber,
    moduleNumber,
    index,
    title: kind === "check" ? `${titles.check}: ${decap(moduleTitle)}` : titles[kind],
    kind,
    minutes,
    xp,
    objective: objectives[kind],
    blocks: blocksFor(trackId, weekNumber, moduleTitle, moduleNumber, kind),
  };
}

/* --------------------------------------------------------------- builder */

function buildModules(trackId: TrackId, plan: WeekPlan, weekNumber: number): LearningModule[] {
  return plan.modules.map((title, moduleIndex) => {
    const moduleNumber = moduleIndex + 1;
    const moduleId = `${trackId}-w${weekNumber}-m${moduleNumber}`;
    const lessons = [
      buildLesson(trackId, weekNumber, moduleNumber, title, 1, "reading", 12, 30),
      buildLesson(trackId, weekNumber, moduleNumber, title, 2, "demo", 18, 40),
      buildLesson(trackId, weekNumber, moduleNumber, title, 3, "check", 10, 50),
    ];

    return {
      id: moduleId,
      weekNumber,
      index: moduleNumber,
      title,
      summary: titleCase(
        `the practical side of ${decap(title)} — what it is for, how it is done well, and how it fails`,
      ),
      minutes: lessons.reduce((total, lesson) => total + lesson.minutes, 0),
      lessons,
      practiceIds: [plan.practice[moduleIndex]],
    };
  });
}

function buildWeeks(trackId: TrackId): Week[] {
  return weekPlans[trackId].map((plan, index) => {
    const number = index + 1;
    return {
      number,
      month: Math.ceil(number / 4),
      theme: plan.theme,
      focus: plan.focus,
      modules: buildModules(trackId, plan, number),
    };
  });
}

const cache = new Map<TrackId, Week[]>();

export function getWeeks(trackId: TrackId): Week[] {
  const existing = cache.get(trackId);
  if (existing) return existing;
  const weeks = buildWeeks(trackId);
  cache.set(trackId, weeks);
  return weeks;
}

export function getWeek(trackId: TrackId, weekNumber: number): Week | undefined {
  return getWeeks(trackId).find((week) => week.number === weekNumber);
}

export function getLesson(trackId: TrackId, lessonId: string): Lesson | undefined {
  for (const week of getWeeks(trackId)) {
    for (const moduleItem of week.modules) {
      const match = moduleItem.lessons.find((lesson) => lesson.id === lessonId);
      if (match) return match;
    }
  }
  return undefined;
}

export function getModule(trackId: TrackId, moduleId: string): LearningModule | undefined {
  for (const week of getWeeks(trackId)) {
    const match = week.modules.find((moduleItem) => moduleItem.id === moduleId);
    if (match) return match;
  }
  return undefined;
}

export function lessonsOfWeek(trackId: TrackId, weekNumber: number): Lesson[] {
  const week = getWeek(trackId, weekNumber);
  if (!week) return [];
  return week.modules.flatMap((moduleItem) => moduleItem.lessons);
}

export function lessonsOfMonth(trackId: TrackId, month: number): Lesson[] {
  return getWeeks(trackId)
    .filter((week) => week.month === month)
    .flatMap((week) => week.modules.flatMap((moduleItem) => moduleItem.lessons));
}

export function totalMinutes(trackId: TrackId): number {
  return getWeeks(trackId).reduce(
    (weekTotal, week) =>
      weekTotal +
      week.modules.reduce((moduleTotal, item) => moduleTotal + item.minutes, 0),
    0,
  );
}

export function weekTheme(trackId: TrackId, weekNumber: number): string {
  return getWeek(trackId, weekNumber)?.theme ?? "";
}

/** Practice activity ids attached to a learning week, in module order. */
export function practiceIdsFor(trackId: TrackId, weekNumber: number): string[] {
  return weekPlans[trackId][weekNumber - 1]?.practice ?? [];
}
