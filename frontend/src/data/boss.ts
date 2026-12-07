import type { BossLevel } from "../types/learner";
import type { TrackId } from "../types/landing";

interface BossCopy {
  title: string;
  tagline: string;
  brief: string;
  problem: string;
  objectives: string[];
  requirements: string[];
}

const copy: Record<TrackId, [BossCopy, BossCopy, BossCopy]> = {
  frontend: [
    {
      title: "Ship the DILP landing page",
      tagline: "One page, every screen, no excuses.",
      brief:
        "The marketing team needs a single-page site for the next cohort. You have the copy and the brand assets. Build it, test it on a phone, and hand it over with a short note explaining your decisions.",
      problem:
        "Last cohort's page looked fine on a laptop and broke on a phone: overlapping text, a menu that would not open and images that pushed the layout sideways.",
      objectives: [
        "Translate a design brief into semantic, responsive markup",
        "Apply a small design system consistently across sections",
        "Prove the page works at 360px and at 1440px",
      ],
      requirements: [
        "Deployed URL plus a public repository",
        "Responsive at 360px, 768px and 1440px",
        "Keyboard navigable, with visible focus states",
        "Lighthouse accessibility score of 90 or above",
        "A 150-word handover note on trade-offs",
      ],
    },
    {
      title: "Build the learner dashboard",
      tagline: "Real data, real states, real edge cases.",
      brief:
        "Build the dashboard a learner sees after signing in: progress, a next lesson, a deadline and a leaderboard. The API is provided; it is sometimes slow and sometimes returns nothing. Handle all three states.",
      problem:
        "The prototype only rendered the happy path. When the API was slow, learners saw a blank screen; when it failed, they saw nothing at all.",
      objectives: [
        "Compose reusable components from a data contract",
        "Model loading, empty, error and success states",
        "Keep the interface usable with a keyboard and a screen reader",
      ],
      requirements: [
        "Repository with a README and a run command",
        "Loading, empty, error and success states for each panel",
        "At least four reusable components, extracted not copy-pasted",
        "Automated test for one critical interaction",
        "Recorded 3-minute walkthrough",
      ],
    },
    {
      title: "Capstone: a product you can defend",
      tagline: "Design it, build it, test it, ship it.",
      brief:
        "Take a real problem from your own context and ship a working frontend for it. This is the piece you will present to facilitators and prospective employers, so scope it to something you can finish well.",
      problem:
        "Most portfolios show screens. Few show judgement: what was cut, what was tested, and what changed after a real user touched it.",
      objectives: [
        "Own a problem from definition to deployed product",
        "Demonstrate engineering judgement under a real constraint",
        "Present and defend your decisions to a panel",
      ],
      requirements: [
        "Deployed product and public repository",
        "Written case study: problem, approach, decisions, outcomes",
        "Evidence of at least one usability test and what changed",
        "Accessibility and performance notes with measurements",
        "10-minute presentation and 5-minute defence",
      ],
    },
  ],
  backend: [
    {
      title: "Ship the admissions API",
      tagline: "Applications in, decisions out, nothing lost.",
      brief:
        "Cedars receives applications through a form. Build the API that accepts them, validates them, stores them and lets staff list them by track and status.",
      problem:
        "The current spreadsheet is edited by five people at once. Applications vanish, duplicates appear and nobody can say which track is oversubscribed.",
      objectives: [
        "Model the data so it cannot describe an impossible state",
        "Expose a small, predictable REST surface",
        "Prove the rules with automated tests",
      ],
      requirements: [
        "Public repository with setup instructions",
        "POST /applications with validation and a 201 response",
        "GET /applications supporting track and status filters",
        "Tests covering success, validation failure and duplicates",
        "A short API document listing every route and status code",
      ],
    },
    {
      title: "Add identity and permissions",
      tagline: "Who are you, and what may you touch?",
      brief:
        "Extend your API so learners can sign in and staff can review applications. Learners may only see their own record; staff may see all. Everything else returns 403.",
      problem:
        "The first version trusted a `user_id` sent by the client. Anyone could read anyone's application by changing a number.",
      objectives: [
        "Implement authentication without storing recoverable passwords",
        "Enforce authorisation on the server, never the client",
        "Handle token expiry and revoked sessions cleanly",
      ],
      requirements: [
        "Password hashing with a per-user salt",
        "Token-based sessions with an expiry",
        "Server-side checks on every protected route",
        "Tests proving a learner cannot read another learner's record",
        "Notes on what you would change before production",
      ],
    },
    {
      title: "Capstone: a service with a lifetime",
      tagline: "Build it, test it, deploy it, watch it.",
      brief:
        "Design and ship a small service that solves a real problem for a real user. It must survive a restart, a bad request and a slow dependency — and you must be able to prove it.",
      problem:
        "Tutorial projects run on a laptop. A service has to run somewhere else, at 2am, without you watching it.",
      objectives: [
        "Own a service from schema to deployment",
        "Demonstrate reliability with tests and logs",
        "Defend the architecture and its trade-offs",
      ],
      requirements: [
        "Deployed service with a working health check",
        "Versioned schema migrations",
        "Integration tests against a real database",
        "Structured logs and one alerting rule",
        "README covering architecture, limits and next steps",
      ],
    },
  ],
  data: [
    {
      title: "Answer the cohort question",
      tagline: "707 applications. One decision.",
      brief:
        "Leadership wants to know where to spend the next recruitment budget. Using the cohort dataset, produce one clear finding with a recommendation, and show the working.",
      problem:
        "The team has three dashboards, four spreadsheets and no shared definition of 'qualified applicant'. Everyone quotes a different number.",
      objectives: [
        "Clean and document a messy dataset",
        "Answer one decision-relevant question with SQL",
        "Present a finding that survives scrutiny",
      ],
      requirements: [
        "Notebook or spreadsheet link, reproducible by someone else",
        "Every number traceable to a query or cell",
        "One chart, chosen deliberately",
        "Half-page memo: finding, confidence, recommendation",
      ],
    },
    {
      title: "Build the tracking dashboard",
      tagline: "One page, four questions.",
      brief:
        "Build a dashboard the programme team can read in thirty seconds: applications by track, admissions, completion and at-risk learners.",
      problem:
        "The weekly report takes a facilitator half a day to assemble by hand, and it is out of date by the time it lands.",
      objectives: [
        "Model the metrics before building the visuals",
        "Design for a non-technical reader",
        "Make the refresh path obvious and repeatable",
      ],
      requirements: [
        "Four metrics, each with a definition and a source",
        "Dashboard link or a reproducible notebook",
        "Colour used to mean something, not to decorate",
        "A note on what the dashboard deliberately does not show",
      ],
    },
    {
      title: "Capstone: an analysis that changes a decision",
      tagline: "From raw data to a room that listens.",
      brief:
        "Choose a dataset that matters to you. Produce a full analysis: question, cleaning, method, findings, limitations and recommendation. Present it to a panel as if they will act on it.",
      problem:
        "Analysts are often judged on charts. The work that matters is the reasoning between the question and the recommendation.",
      objectives: [
        "Own an analysis end to end",
        "Separate evidence from interpretation",
        "Communicate uncertainty honestly",
      ],
      requirements: [
        "Reproducible notebook or workbook",
        "Written report with method and limitations",
        "At least three findings, prioritised",
        "10-minute presentation with an appendix",
        "A stated recommendation with its risk",
      ],
    },
  ],
  product: [
    {
      title: "Redesign the track picker",
      tagline: "Five options, one decision.",
      brief:
        "Applicants drop out at the track selection step. Research the problem, redesign the screen and prove the new version is easier to complete.",
      problem:
        "Five cards look identical at a glance, and applicants cannot tell what each track actually involves day to day.",
      objectives: [
        "Find out why applicants hesitate",
        "Design a picker that supports a confident choice",
        "Test the design with real people",
      ],
      requirements: [
        "Research notes from at least three applicants",
        "Wireframes showing two alternatives",
        "Clickable Figma prototype",
        "Test findings and the changes you made because of them",
      ],
    },
    {
      title: "Design the learner dashboard",
      tagline: "Progress people can feel.",
      brief:
        "Design the dashboard a learner opens every morning. It has to make the next action obvious without turning learning into a slot machine.",
      problem:
        "Gamified dashboards reward clicking, not learning. The team wants motivation without manipulation.",
      objectives: [
        "Prioritise the one next action over everything else",
        "Design progress and streaks honestly",
        "Document the behaviour you are trying to encourage",
      ],
      requirements: [
        "Journey map and key states (new, active, at risk, finished)",
        "High-fidelity screens at desktop and mobile widths",
        "A component library page in Figma",
        "A one-page rationale linking each choice to evidence",
      ],
    },
    {
      title: "Capstone: a product, researched and tested",
      tagline: "Problem, people, prototype, proof.",
      brief:
        "Design a digital product for a real audience. You must show the problem, the research, the decisions, the prototype and what happened when someone used it.",
      problem:
        "A beautiful portfolio with no evidence is a mood board. The panel will ask what you learned when a user disagreed with you.",
      objectives: [
        "Run research that changes your design",
        "Ship a coherent, accessible prototype",
        "Present the work as a defensible case study",
      ],
      requirements: [
        "Research artefacts and synthesis",
        "Interactive prototype with at least two flows",
        "Accessibility annotations and contrast checks",
        "Case study document and 10-minute presentation",
        "Evidence of iteration after testing",
      ],
    },
  ],
  cyber: [
    {
      title: "Assess the small business",
      tagline: "Find it, rank it, fix it.",
      brief:
        "A 12-person studio asks for a security review. Using the authorised lab environment, identify the most serious weaknesses and write the report their director will actually read.",
      problem:
        "The studio has no IT team, one shared admin account, no backups and staff who reuse passwords. Everything feels urgent, so nothing gets fixed.",
      objectives: [
        "Assess a system strictly inside an agreed scope",
        "Rank findings by likelihood and impact",
        "Write recommendations a non-technical reader can action",
      ],
      requirements: [
        "Signed scope and rules of engagement (simulated)",
        "Evidence log for every finding",
        "Risk rating with a stated method",
        "Executive summary under 200 words",
        "Remediation plan in priority order",
      ],
    },
    {
      title: "Respond to the incident",
      tagline: "02:14. Suspicious login. Go.",
      brief:
        "You are handed logs from an overnight incident: failed logins, a successful login and unusual data access. Work through containment, investigation and the write-up.",
      problem:
        "The first responder rebooted the server, destroying volatile evidence, then told nobody for six hours.",
      objectives: [
        "Apply the incident response stages in order",
        "Preserve evidence while containing damage",
        "Communicate clearly during an active incident",
      ],
      requirements: [
        "Timeline of events from the logs",
        "Containment actions with justification",
        "Root-cause hypothesis with supporting evidence",
        "Incident report and a short lessons-learned note",
      ],
    },
    {
      title: "Capstone: the security assessment",
      tagline: "A professional report, not a screenshot dump.",
      brief:
        "Conduct an authorised assessment of a lab environment and produce a report of professional quality: scope, method, findings, risk, remediation and a leadership briefing.",
      problem:
        "Technical findings without business context get ignored. The report has to make risk legible to the person holding the budget.",
      objectives: [
        "Own an assessment from scoping to briefing",
        "Produce evidence that stands up to review",
        "Translate technical risk into business language",
      ],
      requirements: [
        "Scope, authorisation and method statement",
        "Findings with evidence and CVSS-style ratings",
        "Remediation roadmap with owners and effort",
        "Executive briefing deck and a 10-minute defence",
        "Reflection on what you would test next",
      ],
    },
  ],
};

const levelNames = ["Foundation", "Development", "Mastery"];

export function getBossLevels(trackId: TrackId): BossLevel[] {
  return copy[trackId].map((entry, index) => ({
    month: index + 1,
    name: levelNames[index],
    title: entry.title,
    tagline: entry.tagline,
    brief: entry.brief,
    problem: entry.problem,
    objectives: entry.objectives,
    requirements: entry.requirements,
    criteria: [
      { label: "Meets the brief", weight: 30 },
      { label: "Technical / craft quality", weight: 30 },
      { label: "Evidence and testing", weight: 20 },
      { label: "Communication and handover", weight: 20 },
    ],
    daysLeft: 26 - index * 7,
    xp: 600 + index * 200,
  }));
}

export function getBossLevel(trackId: TrackId, month: number): BossLevel | undefined {
  return getBossLevels(trackId).find((level) => level.month === month);
}
