import type { TrackId } from "../types/landing";

/**
 * The graduation exercise is separate from the monthly Boss Levels: it asks the
 * learner to defend a complete piece of work. Submissions are checked against
 * explicit requirements, so a random paragraph cannot pass.
 */

export interface GraduationCheckpoint {
  id: string;
  label: string;
  hint: string;
  keywords: string[];
}

export interface GraduationExercise {
  trackId: TrackId;
  title: string;
  scenario: string;
  brief: string;
  deliverables: string[];
  constraints: string[];
  minChars: number;
  starter: string;
  checkpoints: GraduationCheckpoint[];
}

export const graduationExercises: Record<TrackId, GraduationExercise> = {
  frontend: {
    trackId: "frontend",
    title: "Ship and defend a production interface",
    scenario:
      "A community clinic needs a booking page that works on a shared phone with a slow connection. You have one page, one form and one confirmation screen to build, and the clinic coordinator will judge it with real patients.",
    brief:
      "Submit the link to your deployed interface and a written walkthrough of the decisions you made. The walkthrough is as important as the build: a reviewer must be able to see how you thought, not only what you shipped.",
    deliverables: [
      "A deployed URL for the booking page",
      "The repository or source for the page",
      "A walkthrough covering layout, state, data fetching and accessibility",
    ],
    constraints: [
      "The page must work at 360px wide and with a keyboard alone",
      "Every network call needs a loading and an error state",
      "No layout shift when the confirmation panel opens",
    ],
    minChars: 650,
    starter:
      "Evidence link: https://\n\n1. The problem and who it is for\n\n2. How the page is structured\n\n3. State and data fetching\n\n4. Accessibility and responsive behaviour\n\n5. What I would change with another week",
    checkpoints: [
      {
        id: "structure",
        label: "Explains the component and state structure",
        hint: "Name the components you built and where state lives.",
        keywords: ["component", "state", "prop", "hook", "react"],
      },
      {
        id: "responsive",
        label: "Justifies responsive and accessible decisions",
        hint: "Mention small screens, keyboard use, labels, contrast or ARIA.",
        keywords: ["responsive", "accessib", "keyboard", "aria", "contrast", "mobile"],
      },
      {
        id: "data",
        label: "Shows how data fetching and failure are handled",
        hint: "Describe the request, the loading state and what the learner sees on failure.",
        keywords: ["fetch", "api", "loading", "error", "request"],
      },
      {
        id: "quality",
        label: "Reflects on testing or performance",
        hint: "Say what you measured or tested, and what the result was.",
        keywords: ["test", "performance", "lighthouse", "bundle", "audit"],
      },
    ],
  },
  backend: {
    trackId: "backend",
    title: "Build and defend an authenticated API",
    scenario:
      "A training provider needs an API for enrolments: create a learner, list enrolments, record a payment and expose one protected report. Another developer will consume it without talking to you.",
    brief:
      "Submit the repository and a written walkthrough of your API contract, data model, validation and security decisions. Include at least one failure case you deliberately handled.",
    deliverables: [
      "A repository with the API and its migrations",
      "The endpoint contract (paths, methods, request and response bodies)",
      "A walkthrough of validation, authentication and error handling",
    ],
    constraints: [
      "Passwords must never be stored or returned in plain text",
      "Requests must be validated before they reach the database",
      "The protected report must reject an unauthenticated request",
    ],
    minChars: 650,
    starter:
      "Evidence link: https://\n\n1. The endpoints and what each returns\n\n2. Data model and migrations\n\n3. Validation\n\n4. Authentication and permissions\n\n5. A failure I handled, and how\n\n6. What I would change next",
    checkpoints: [
      {
        id: "contract",
        label: "Documents the endpoint contract",
        hint: "Name the paths, methods and the shape of a response.",
        keywords: ["endpoint", "get", "post", "/api", "route", "response"],
      },
      {
        id: "model",
        label: "Explains the data model and validation",
        hint: "Mention tables, relationships, schema or Pydantic validation.",
        keywords: ["database", "postgres", "sql", "model", "schema", "validat"],
      },
      {
        id: "security",
        label: "Explains authentication and permissions",
        hint: "Describe hashing, tokens and who may call what.",
        keywords: ["auth", "token", "password", "hash", "permission", "jwt"],
      },
      {
        id: "failure",
        label: "Describes a failure case and its handling",
        hint: "Be specific: status code, message and what the caller should do.",
        keywords: ["error", "fail", "400", "401", "404", "500", "exception"],
      },
    ],
  },
  data: {
    trackId: "data",
    title: "Answer a real question with data",
    scenario:
      "A programme manager wants to know why completion rates fell in the second cohort. You have a messy export, access to the enrolment database and one week.",
    brief:
      "Submit your analysis notebook or dashboard link and a written brief that states the question, how you cleaned the data, what you found and what you cannot conclude.",
    deliverables: [
      "The notebook, dashboard or repository link",
      "A written brief with the question and the answer",
      "One recommendation with its limitation stated",
    ],
    constraints: [
      "Every chart must state its source and time window",
      "Missing and duplicate records must be handled explicitly",
      "The conclusion must distinguish correlation from cause",
    ],
    minChars: 650,
    starter:
      "Evidence link: https://\n\n1. The question and the dataset\n\n2. Cleaning decisions\n\n3. Analysis approach\n\n4. Findings\n\n5. Recommendation\n\n6. Limitations",
    checkpoints: [
      {
        id: "question",
        label: "States the question and the dataset",
        hint: "Say where the data came from, how many rows and which period.",
        keywords: ["dataset", "question", "rows", "source", "period", "cohort"],
      },
      {
        id: "cleaning",
        label: "Documents cleaning and validation decisions",
        hint: "Mention missing values, duplicates, types or excluded records.",
        keywords: ["clean", "missing", "duplicate", "null", "type", "excluded"],
      },
      {
        id: "method",
        label: "Explains the analysis method",
        hint: "Name SQL, pandas, grouping, joins or the metric you calculated.",
        keywords: ["sql", "pandas", "group", "join", "python", "metric"],
      },
      {
        id: "limits",
        label: "Separates insight from limitation",
        hint: "State what the data cannot prove, and one caveat.",
        keywords: ["insight", "recommend", "limitation", "bias", "caveat", "cannot"],
      },
    ],
  },
  product: {
    trackId: "product",
    title: "Design and defend an end-to-end case study",
    scenario:
      "A local savings group keeps its records in a paper ledger and loses track of contributions. Design a small product that helps them, and prove the decisions with evidence.",
    brief:
      "Submit the Figma link and a case study covering research, the defined problem, your flows, the visual decisions and what happened when you tested it.",
    deliverables: [
      "A Figma file with wireframes and a clickable prototype",
      "A case study with research evidence and decisions",
      "A note on usability testing and what changed afterwards",
    ],
    constraints: [
      "Claims about users must come from research, not assumption",
      "The prototype must cover the primary task end to end",
      "Accessibility must be considered in colour and type",
    ],
    minChars: 650,
    starter:
      "Evidence link: https://\n\n1. The problem and who has it\n\n2. Research and what I learned\n\n3. Flows and wireframes\n\n4. Visual and interaction decisions\n\n5. Usability testing and changes\n\n6. What I would do next",
    checkpoints: [
      {
        id: "problem",
        label: "Defines the problem and the user",
        hint: "Describe the person, the situation and the evidence you gathered.",
        keywords: ["problem", "user", "research", "interview", "persona"],
      },
      {
        id: "flows",
        label: "Explains the flows and structure",
        hint: "Mention journeys, information architecture, wireframes or prototype screens.",
        keywords: ["flow", "wireframe", "screen", "journey", "prototype", "architect"],
      },
      {
        id: "visual",
        label: "Justifies visual and interaction decisions",
        hint: "Talk about hierarchy, type, colour, spacing or components.",
        keywords: ["type", "colour", "color", "spacing", "hierarchy", "component"],
      },
      {
        id: "testing",
        label: "Reports usability testing and iteration",
        hint: "Say who tested it, what broke and what you changed.",
        keywords: ["usability", "test", "feedback", "iterate", "accessib"],
      },
    ],
  },
  cyber: {
    trackId: "cyber",
    title: "Produce an authorised defensive security assessment",
    scenario:
      "A small organisation asks you to review an isolated training environment they own. You have written authorisation, a defined scope and one week to report.",
    brief:
      "Submit your assessment report and supporting evidence. Everything must stay inside the authorised lab; the value is in clear findings, evidence and practical remediation.",
    deliverables: [
      "The report with scope, method, findings and severity",
      "Evidence for each finding (logs, requests or screenshots)",
      "A remediation plan prioritised by risk",
    ],
    constraints: [
      "Only the authorised scope may be tested",
      "Findings must include reproducible evidence",
      "Recommendations must be practical for a small team",
    ],
    minChars: 650,
    starter:
      "Evidence link: https://\n\n1. Scope and authorisation\n\n2. Method\n\n3. Findings and severity\n\n4. Evidence\n\n5. Remediation plan\n\n6. What I would test next",
    checkpoints: [
      {
        id: "scope",
        label: "States scope and authorisation",
        hint: "Say who authorised the work and exactly what was in scope.",
        keywords: ["scope", "authoris", "authoriz", "permission", "consent", "lab"],
      },
      {
        id: "findings",
        label: "Reports findings with severity",
        hint: "Name the weakness, its impact and how you rated it.",
        keywords: ["finding", "vulnerab", "risk", "severity", "impact"],
      },
      {
        id: "evidence",
        label: "Supports findings with evidence",
        hint: "Reference a log, request, packet capture or screenshot.",
        keywords: ["log", "evidence", "packet", "request", "screenshot", "capture"],
      },
      {
        id: "remediation",
        label: "Gives a prioritised remediation plan",
        hint: "Explain the fix, the owner and what to do first.",
        keywords: ["remediat", "fix", "patch", "mitigat", "control", "priority"],
      },
    ],
  },
};

export interface GraduationEvaluation {
  passed: boolean;
  score: number;
  met: string[];
  missed: GraduationCheckpoint[];
  reasons: string[];
}

export function evaluateGraduation(
  exercise: GraduationExercise,
  submission: string,
): GraduationEvaluation {
  const text = submission.trim();
  const lower = text.toLowerCase();

  const met: string[] = [];
  const missed: GraduationCheckpoint[] = [];

  for (const checkpoint of exercise.checkpoints) {
    const found = checkpoint.keywords.some((keyword) => lower.includes(keyword));
    if (found) met.push(checkpoint.id);
    else missed.push(checkpoint);
  }

  const reasons: string[] = [];
  if (text.length < exercise.minChars) {
    reasons.push(
      `Write at least ${exercise.minChars} characters so your reasoning is reviewable (you have ${text.length}).`,
    );
  }
  if (!/https?:\/\/\S+\.\S+/.test(text)) {
    reasons.push("Include a link to the submitted work (repository, deployment, notebook or Figma file).");
  }
  const paragraphs = text.split(/\n\s*\n/).filter((part) => part.trim().length >= 40);
  if (paragraphs.length < 3) {
    reasons.push("Separate the submission into at least three short sections.");
  }
  if (missed.length > 0) {
    reasons.push(`Cover the ${missed.length} outstanding requirement${missed.length > 1 ? "s" : ""} listed below.`);
  }

  const score = Math.round((met.length / exercise.checkpoints.length) * 100);
  return { passed: reasons.length === 0, score, met, missed, reasons };
}
