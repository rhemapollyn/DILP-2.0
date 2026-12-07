import type { Project, TeamMember } from "../types/learner";
import type { TrackId } from "../types/landing";

interface ProjectCopy {
  title: string;
  summary: string;
  brief: string;
  deliverable: string;
  helper: string;
}

interface TrackProjectCopy {
  orientation: ProjectCopy;
  squad: ProjectCopy;
  capstone: ProjectCopy;
  objectives: string[];
  requirements: string[];
}

const copy: Record<TrackId, TrackProjectCopy> = {
  frontend: {
    orientation: {
      title: "Your first shipped page",
      summary: "A one-page site for a cause you care about, built from scratch.",
      brief:
        "Pick an organisation you know — a club, a charity, a friend's business. Build them a single responsive page: who they are, what they offer and how to get in touch. Ship it somewhere public.",
      deliverable: "Deployed URL + repository",
      helper: "GitHub Pages, Netlify and Vercel all accept a static build.",
    },
    squad: {
      title: "Squad build: the learner dashboard",
      summary: "A three-person team builds one dashboard, split by component.",
      brief:
        "In teams of three, build a dashboard from a shared design file. Split the work by component, agree a contract first, and integrate at least twice before the deadline. Everyone ships code and everyone reviews code.",
      deliverable: "Team repository + pull request links",
      helper: "Each member needs at least one merged pull request and one review.",
    },
    capstone: {
      title: "Graduation project: shipped product",
      summary: "A complete frontend product, presented to a panel.",
      brief:
        "Own a real problem end to end: research, build, test, ship and present. This is the work that represents you after DILP, so choose something you would be proud to demo.",
      deliverable: "Live product, repository and case study",
      helper: "Include your performance and accessibility measurements.",
    },
    objectives: [
      "Turn a brief into a scoped, buildable plan",
      "Work in small, reviewable increments",
      "Prove the result works for real users",
    ],
    requirements: [
      "Responsive at 360px and 1440px",
      "Semantic markup and keyboard access",
      "Repository with a README and run command",
      "Evidence of testing and what changed",
    ],
  },
  backend: {
    orientation: {
      title: "Your first API",
      summary: "A small service with one resource and real validation.",
      brief:
        "Build an API for something you actually track — books, workouts, applications. One resource, full CRUD, real validation and a documented error shape.",
      deliverable: "Repository + API document",
      helper: "A README with example requests is enough; no hosting required.",
    },
    squad: {
      title: "Squad build: admissions service",
      summary: "A three-person team ships one service with tests.",
      brief:
        "In teams of three, build the admissions service: one member owns the schema, one owns routes, one owns tests and review. Agree the contract in writing before anyone codes.",
      deliverable: "Team repository + test output",
      helper: "Include the commands that run your test suite.",
    },
    capstone: {
      title: "Graduation project: a service with a lifetime",
      summary: "A deployed service, documented and defended.",
      brief:
        "Ship a service that solves a real problem: deployed, migrated, tested and observable. Present the architecture and the trade-offs you accepted.",
      deliverable: "Deployed service + architecture document",
      helper: "A health endpoint and structured logs are part of the deliverable.",
    },
    objectives: [
      "Model data so invalid states are impossible",
      "Keep the API surface small and predictable",
      "Prove behaviour with tests, not claims",
    ],
    requirements: [
      "Validation on every input",
      "Automated tests for success and failure",
      "Schema migrations in version control",
      "README covering setup, limits and next steps",
    ],
  },
  data: {
    orientation: {
      title: "Your first real dataset",
      summary: "Ask one question of a messy dataset and answer it honestly.",
      brief:
        "Find an open dataset that interests you. Clean it, ask one question, answer it with a query or pivot, and write a half page explaining what you can and cannot conclude.",
      deliverable: "Notebook or workbook + memo",
      helper: "State your sample size, exclusions and one limitation.",
    },
    squad: {
      title: "Squad build: programme dashboard",
      summary: "A three-person team builds one dashboard from shared definitions.",
      brief:
        "In teams of three, build a dashboard for the DILP team. Agree metric definitions first, split the analysis, and merge into one reproducible view. Every number must trace back to a query.",
      deliverable: "Dashboard link + metric dictionary",
      helper: "The metric dictionary is part of the grade, not an extra.",
    },
    capstone: {
      title: "Graduation project: analysis that changes a decision",
      summary: "A full analysis, presented to a panel.",
      brief:
        "Choose a question that matters. Deliver the full arc: cleaning, method, findings, limitations and a recommendation. Present it as if the room will act on it.",
      deliverable: "Reproducible notebook + report + presentation",
      helper: "Prioritise three findings; depth beats breadth.",
    },
    objectives: [
      "Define a question before touching the data",
      "Keep every number reproducible",
      "Communicate uncertainty without hedging",
    ],
    requirements: [
      "Documented cleaning steps",
      "Queries or code for every figure",
      "One chart per key finding",
      "Explicit limitations and recommendation",
    ],
  },
  product: {
    orientation: {
      title: "Your first design critique",
      summary: "Redesign one screen you use badly every week.",
      brief:
        "Pick a screen you use often and find frustrating. Document what fails, sketch three alternatives, prototype the strongest one and write a short rationale.",
      deliverable: "Figma link + rationale",
      helper: "Show the before as well as the after.",
    },
    squad: {
      title: "Squad build: track picker",
      summary: "A three-person team researches, designs and tests one flow.",
      brief:
        "In teams of three, redesign the track picker. One owns research, one owns interaction, one owns visual system. Test with three applicants before you present.",
      deliverable: "Prototype + research notes + test findings",
      helper: "Show what changed because of the tests.",
    },
    capstone: {
      title: "Graduation project: a product, proven",
      summary: "Research, prototype, test and present a complete product.",
      brief:
        "Design a digital product for a real audience. Research it, prototype the core flows, test with real people and present the case study with evidence of iteration.",
      deliverable: "Prototype + case study + presentation",
      helper: "Accessibility annotations are required, not optional.",
    },
    objectives: [
      "Let research change the design",
      "Ship a coherent, accessible prototype",
      "Present decisions with evidence",
    ],
    requirements: [
      "Research artefacts and synthesis",
      "Two tested flows in a clickable prototype",
      "Component library and design tokens",
      "Case study with iteration evidence",
    ],
  },
  cyber: {
    orientation: {
      title: "Your first security review",
      summary: "Assess a small organisation against the basics.",
      brief:
        "Choose a small organisation you know (or use the provided scenario). Review identity, patching, backups and awareness. Write a one-page summary with three prioritised fixes.",
      deliverable: "Assessment note (PDF or link)",
      helper: "Stay hypothetical: no scanning systems you do not own.",
    },
    squad: {
      title: "Squad build: incident simulation",
      summary: "A three-person team responds to one incident and reports.",
      brief:
        "In teams of three, work the incident scenario: one leads containment, one owns the timeline, one owns communications. Produce one joint report and a five-minute briefing.",
      deliverable: "Incident report + briefing deck",
      helper: "Every action must cite a log line or an observation.",
    },
    capstone: {
      title: "Graduation project: professional assessment",
      summary: "An authorised assessment, reported to a professional standard.",
      brief:
        "Run an authorised assessment of the lab environment end to end: scope, method, findings, risk and remediation. Brief leadership in ten minutes and defend your conclusions.",
      deliverable: "Full report + executive briefing",
      helper: "Technical accuracy and readability are weighted equally.",
    },
    objectives: [
      "Work strictly inside written authorisation",
      "Produce findings that stand up to review",
      "Translate risk for a non-technical audience",
    ],
    requirements: [
      "Scope and method statement",
      "Evidence log for each finding",
      "Risk ratings with a stated method",
      "Remediation roadmap with owners",
    ],
  },
};

const teamMembers = (tone: "peach" | "mint" | "blue"): TeamMember[] => [
  { id: "you", name: "You", role: "Lead", contribution: 46, status: "accepted", tone },
  { id: "tobi", name: "Tobi Adeyemi", role: "Interface", contribution: 31, status: "accepted", tone: "mint" },
  { id: "zainab", name: "Zainab Bello", role: "Research", contribution: 23, status: "accepted", tone: "peach" },
];

export function getProjects(trackId: TrackId): Project[] {
  const entry = copy[trackId];
  const tone = trackId === "frontend" ? "peach" : trackId === "backend" ? "mint" : trackId === "data" ? "blue" : trackId === "product" ? "yellow" : "sky";

  return [
    {
      id: `${trackId}-orientation`,
      trackId,
      title: entry.orientation.title,
      kind: "solo",
      summary: entry.orientation.summary,
      brief: entry.orientation.brief,
      objectives: entry.objectives.slice(0, 2),
      requirements: entry.requirements.slice(0, 3),
      deliverableLabel: entry.orientation.deliverable,
      deliverableHelper: entry.orientation.helper,
      due: "Fri 5 Dec",
      xp: 250,
      milestones: [
        { id: "scope", title: "Scope agreed", due: "Mon 24 Nov" },
        { id: "build", title: "First version complete", due: "Wed 26 Nov" },
        { id: "review", title: "Self-review against requirements", due: "Thu 27 Nov" },
        { id: "submit", title: "Submit deliverable", due: "Fri 5 Dec" },
      ],
    },
    {
      id: `${trackId}-squad`,
      trackId,
      title: entry.squad.title,
      kind: "team",
      summary: entry.squad.summary,
      brief: entry.squad.brief,
      objectives: entry.objectives,
      requirements: entry.requirements,
      deliverableLabel: entry.squad.deliverable,
      deliverableHelper: entry.squad.helper,
      due: "Fri 19 Dec",
      xp: 400,
      milestones: [
        { id: "team", title: "Team formed and roles agreed", due: "Mon 8 Dec" },
        { id: "contract", title: "Shared contract agreed", due: "Tue 9 Dec" },
        { id: "integrate", title: "First integration", due: "Fri 12 Dec" },
        { id: "review", title: "Peer review complete", due: "Wed 17 Dec" },
        { id: "submit", title: "Collective submission", due: "Fri 19 Dec" },
      ],
      team: teamMembers(tone === "yellow" ? "peach" : tone === "sky" ? "blue" : tone),
    },
    {
      id: `${trackId}-capstone`,
      trackId,
      title: entry.capstone.title,
      kind: "team",
      summary: entry.capstone.summary,
      brief: entry.capstone.brief,
      objectives: entry.objectives,
      requirements: entry.requirements,
      deliverableLabel: entry.capstone.deliverable,
      deliverableHelper: entry.capstone.helper,
      due: "Fri 30 Jan",
      xp: 800,
      milestones: [
        { id: "proposal", title: "Proposal approved", due: "Mon 5 Jan" },
        { id: "research", title: "Research and requirements", due: "Fri 9 Jan" },
        { id: "build", title: "Core build complete", due: "Fri 16 Jan" },
        { id: "test", title: "Testing and iteration", due: "Mon 26 Jan" },
        { id: "present", title: "Final submission and presentation", due: "Fri 30 Jan" },
      ],
      team: teamMembers("blue"),
    },
  ];
}

export function getProject(trackId: TrackId, id: string): Project | undefined {
  return getProjects(trackId).find((project) => project.id === id);
}
