import type { Activity, ActivityKind, QuizQuestion } from "../types/learner";
import type { TrackId } from "../types/landing";
import { decap, getWeeks, practiceIdsFor, quizFor } from "./curriculum";

/* ------------------------------------------------------------ authored set */

const authored: Activity[] = [
  {
    id: "fe-html",
    trackId: "frontend",
    weekNumber: 1,
    title: "Rebuild the DILP hero with semantic HTML",
    summary: "Turn a div soup into landmarks, headings and a real link — no CSS required.",
    kind: "code",
    minutes: 20,
    xp: 60,
    brief:
      "The starter below is a working page built entirely from <div> elements. Rewrite it so the structure is meaningful: a landmark, one page heading, a paragraph and a real link. You do not need to style it — a screen reader should be able to navigate it.",
    requirements: [
      "Use a <main> landmark for the primary content",
      "One <h1> that describes the page",
      "The call to action is an <a> with an href",
    ],
    code: {
      language: "html",
      filename: "hero.html",
      starter: `<div class="page">
  <div class="headline">Digital Innovation &amp; Leadership</div>
  <div class="copy">Twelve weeks. Five tracks. One cohort.</div>
  <div class="cta" onclick="go()">Choose your track</div>
</div>`,
      solution: `<main class="page">
  <h1>Digital Innovation &amp; Leadership</h1>
  <p class="copy">Twelve weeks. Five tracks. One cohort.</p>
  <a class="cta" href="/choose-track">Choose your track</a>
</main>`,
      hint: "Replace the wrapper divs with <main>, <h1>, <p> and <a href=\"/choose-track\">.",
      checks: [
        { label: "Uses a <main> landmark", mustInclude: "<main" },
        { label: "Has a single <h1>", mustInclude: "<h1" },
        { label: "Call to action is a link with href", mustInclude: "href=" },
        { label: "Keeps the cohort line as a paragraph", mustInclude: "<p" },
      ],
    },
  },
  {
    id: "fe-flex",
    trackId: "frontend",
    weekNumber: 2,
    title: "Make a card grid that never breaks",
    summary: "One grid rule that works from 360px to 1440px without media queries.",
    kind: "code",
    minutes: 25,
    xp: 60,
    brief:
      "The starter stacks the cards on every screen. Finish the `.track-grid` rule so it lays out as many 240px columns as will fit, and wraps gracefully on a phone. Write CSS only.",
    requirements: [
      "Uses CSS Grid or Flexbox",
      "Cards never get narrower than 240px",
      "Spacing between cards is consistent",
    ],
    code: {
      language: "css",
      filename: "tracks.css",
      starter: `.track-grid {
  /* TODO: lay the cards out in a responsive grid */
}

.track-card {
  min-width: 0;
}`,
      solution: `.track-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.track-card {
  min-width: 0;
}`,
      hint: "`repeat(auto-fit, minmax(240px, 1fr))` is your friend.",
      checks: [
        { label: "Declares a grid or flex layout", mustInclude: "display: grid" },
        { label: "Sets a 240px minimum column", mustInclude: "240px" },
        { label: "Wraps columns to fill the row", mustInclude: "1fr" },
        { label: "Adds consistent gap", mustInclude: "gap" },
      ],
    },
  },
  {
    id: "be-fastapi",
    trackId: "backend",
    weekNumber: 4,
    title: "Add a read endpoint that fails properly",
    summary: "Two routes, one 404 and a response model that documents itself.",
    kind: "code",
    minutes: 30,
    xp: 70,
    brief:
      "The starter has a POST route that creates tracks. Add a GET route that returns every track, and a GET route for one track that raises a 404 when the id does not exist. Keep the response model.",
    requirements: [
      "GET /tracks returns the full list",
      "GET /tracks/{track_id} returns one track or 404",
      "The 404 uses HTTPException with a useful detail",
    ],
    code: {
      language: "python",
      filename: "app/main.py",
      starter: `from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()

class Track(BaseModel):
    id: int
    name: str

tracks: list[Track] = []

@app.post("/tracks", status_code=201)
def create_track(track: Track) -> Track:
    tracks.append(track)
    return track

# TODO: list route
# TODO: detail route with a 404`,
      solution: `from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()

class Track(BaseModel):
    id: int
    name: str

tracks: list[Track] = []

@app.post("/tracks", status_code=201)
def create_track(track: Track) -> Track:
    tracks.append(track)
    return track

@app.get("/tracks")
def list_tracks() -> list[Track]:
    return tracks

@app.get("/tracks/{track_id}")
def get_track(track_id: int) -> Track:
    for track in tracks:
        if track.id == track_id:
            return track
    raise HTTPException(status_code=404, detail="Track not found")`,
      hint: "`@app.get(\"/tracks\")` then iterate. For the detail route, loop and `raise HTTPException(status_code=404, detail=...)`.",
      checks: [
        { label: "Declares a GET route", mustInclude: "@app.get" },
        { label: "Returns the list", mustInclude: "return tracks" },
        { label: "Raises HTTPException", mustInclude: "HTTPException" },
        { label: "Uses status 404", mustInclude: "404" },
      ],
    },
  },
  {
    id: "be-sql",
    trackId: "backend",
    weekNumber: 6,
    title: "Write the admissions report query",
    summary: "One query: per-track applications, admitted and admit rate.",
    kind: "sql",
    minutes: 25,
    xp: 60,
    brief:
      "The `applications` table has `id`, `track`, `status` ('applied' | 'admitted' | 'rejected') and `submitted_at`. Write a query that returns one row per track with the number of applications and the number admitted, ordered by applications descending.",
    requirements: [
      "Groups by track",
      "Counts applications and admissions",
      "Orders by applications, highest first",
    ],
    code: {
      language: "sql",
      filename: "admissions.sql",
      starter: `-- applications(id, track, status, submitted_at)
SELECT
FROM applications;`,
      solution: `SELECT
  track,
  COUNT(*) AS applications,
  SUM(CASE WHEN status = 'admitted' THEN 1 ELSE 0 END) AS admitted
FROM applications
GROUP BY track
ORDER BY applications DESC;`,
      hint: "`COUNT(*)` plus `SUM(CASE WHEN status = 'admitted' THEN 1 ELSE 0 END)`.",
      checks: [
        { label: "Selects from applications", mustInclude: "FROM applications" },
        { label: "Groups by track", mustInclude: "GROUP BY" },
        { label: "Counts rows", mustInclude: "COUNT(" },
        { label: "Orders the result", mustInclude: "ORDER BY" },
      ],
    },
  },
  {
    id: "da-sheet",
    trackId: "data",
    weekNumber: 1,
    title: "Finish the cohort summary sheet",
    summary: "Fill in the missing totals and admit rates for the cohort table.",
    kind: "grid",
    minutes: 20,
    xp: 60,
    brief:
      "The table is nearly complete. Fill the blank cells: the total applications, and the admit rate for each track as a percentage to one decimal place (for example 5.7%).",
    requirements: ["Total applications is correct", "Every admit rate is a percentage to one decimal"],
    sheet: {
      columns: ["Track", "Applications", "Admitted", "Admit rate"],
      rows: [
        ["Frontend", "212", "12", ""],
        ["Backend", "168", "9", ""],
        ["Data", "154", "11", ""],
        ["Design", "98", "7", ""],
        ["Cyber", "75", "5", ""],
        ["Total", "", "44", ""],
      ],
      solution: [
        ["Frontend", "212", "12", "5.7%"],
        ["Backend", "168", "9", "5.4%"],
        ["Data", "154", "11", "7.1%"],
        ["Design", "98", "7", "7.1%"],
        ["Cyber", "75", "5", "6.7%"],
        ["Total", "707", "44", "6.2%"],
      ],
      tasks: [
        { cell: "D2", label: "Frontend admit rate", expect: "5.7%" },
        { cell: "D3", label: "Backend admit rate", expect: "5.4%" },
        { cell: "D4", label: "Data admit rate", expect: "7.1%" },
        { cell: "D5", label: "Design admit rate", expect: "7.1%" },
        { cell: "D6", label: "Cyber admit rate", expect: "6.7%" },
        { cell: "B7", label: "Total applications", expect: "707" },
        { cell: "D7", label: "Overall admit rate", expect: "6.2%" },
      ],
    },
  },
  {
    id: "da-group",
    trackId: "data",
    weekNumber: 4,
    title: "Weekly applications by track",
    summary: "Group, count and sort — the query you will write most often.",
    kind: "sql",
    minutes: 20,
    xp: 60,
    brief:
      "Using `applications(id, track, submitted_at, score)`, return one row per track with the number of applications and the average score rounded to one decimal. Order by applications descending.",
    requirements: ["One row per track", "Average score rounded to 1dp", "Sorted by applications"],
    code: {
      language: "sql",
      filename: "weekly.sql",
      starter: `SELECT track
FROM applications;`,
      solution: `SELECT
  track,
  COUNT(*) AS applications,
  ROUND(AVG(score), 1) AS average_score
FROM applications
GROUP BY track
ORDER BY applications DESC;`,
      hint: "Aggregate functions plus GROUP BY, then ORDER BY the count.",
      checks: [
        { label: "Groups by track", mustInclude: "GROUP BY track" },
        { label: "Counts applications", mustInclude: "COUNT(" },
        { label: "Averages the score", mustInclude: "AVG(" },
        { label: "Sorts the result", mustInclude: "ORDER BY" },
      ],
    },
  },
  {
    id: "pd-wireframe",
    trackId: "product",
    weekNumber: 5,
    title: "Order the wireframing sprint",
    summary: "Put the five steps of a low-fidelity sprint back in the right order.",
    kind: "order",
    minutes: 12,
    xp: 50,
    brief:
      "A facilitator asked you to run a one-hour wireframing sprint for the DILP track picker. The steps below are shuffled. Put them in the order that keeps the team focused on the problem before the pixels.",
    requirements: ["Correct order from task definition to tested frames"],
    order: {
      items: [
        "Turn the winner into a Figma frame",
        "Write the task the screen must support",
        "Test the sketch with two users",
        "Sketch three low-fidelity layouts",
        "Pick one and annotate the flow",
      ],
      correct: [
        "Write the task the screen must support",
        "Sketch three low-fidelity layouts",
        "Pick one and annotate the flow",
        "Test the sketch with two users",
        "Turn the winner into a Figma frame",
      ],
    },
  },
  {
    id: "pd-test-plan",
    trackId: "product",
    weekNumber: 8,
    title: "Write a five-participant test plan",
    summary: "Goal, participants, tasks and what counts as success.",
    kind: "written",
    minutes: 25,
    xp: 60,
    brief:
      "Write a usability test plan for the DILP track picker. Keep it under 200 words but make it runnable by someone else: what you are testing, who you will recruit, the tasks they attempt, and how you will judge success.",
    requirements: [
      "Names the single goal of the test",
      "Describes participants and how many",
      "Gives at least two concrete tasks",
      "Defines what success looks like",
    ],
    deliverable: {
      label: "Your test plan",
      placeholder: "Goal: …\nParticipants: …\nTasks: …\nSuccess criteria: …",
      helper: "Facilitators look for a clear goal and tasks that do not lead the participant.",
    },
  },
  {
    id: "cy-phish",
    trackId: "cyber",
    weekNumber: 5,
    title: "Spot the phishing attempt",
    summary: "Three real-world style messages. Decide, then read the reasoning.",
    kind: "quiz",
    minutes: 12,
    xp: 50,
    brief:
      "Three staff members forwarded you a message. For each one, decide whether it is a phishing attempt and what they should do next.",
    requirements: ["Answer all three scenarios"],
    questions: [
      {
        id: "cy-phish-1",
        prompt:
          "From: it-support@cedars-helpdesk.co — 'Your mailbox is full. Confirm your password within 2 hours or lose access.'",
        options: [
          "Legitimate — it mentions the helpdesk",
          "Phishing — lookalike domain, urgency and a password request",
          "Legitimate — it gives a deadline",
          "Unclear — reply and ask if it is real",
        ],
        answer: 1,
        explanation:
          "The domain is not cedars' own, the urgency is manufactured, and no real helpdesk asks for a password. Report it and delete it.",
      },
      {
        id: "cy-phish-2",
        prompt:
          "A message from a known colleague asks you to open an unexpected 'invoice.zip'. The writing style is unusually formal.",
        options: [
          "Open it — the sender is a colleague",
          "Verify through another channel before opening anything",
          "Forward it to the whole team",
          "Reply with your account details",
        ],
        answer: 1,
        explanation:
          "A compromised colleague account is common. Confirm out of band (call or chat) and never open unexpected archives.",
      },
      {
        id: "cy-phish-3",
        prompt: "What is the correct first action after a staff member reports clicking a phishing link?",
        options: [
          "Tell them to change their password later",
          "Contain: reset credentials, revoke sessions and check for unusual activity",
          "Delete the email and move on",
          "Wait to see whether anything happens",
        ],
        answer: 1,
        explanation:
          "Containment first: revoke sessions, reset credentials, then investigate what the link may have captured.",
      },
    ],
  },
  {
    id: "cy-incident",
    trackId: "cyber",
    weekNumber: 9,
    title: "Order the incident response",
    summary: "Contain, investigate, eradicate, recover, review.",
    kind: "order",
    minutes: 12,
    xp: 50,
    brief:
      "A laptop on the staff network is showing ransomware notes. Put the response stages in the order your team should follow them.",
    requirements: ["Correct order of the five response stages"],
    order: {
      items: [
        "Recover systems from a known-good backup",
        "Contain the affected device and isolate the network segment",
        "Review what happened and update the playbook",
        "Identify the malware and how it entered",
        "Remove the cause and patch the entry point",
      ],
      correct: [
        "Contain the affected device and isolate the network segment",
        "Identify the malware and how it entered",
        "Remove the cause and patch the entry point",
        "Recover systems from a known-good backup",
        "Review what happened and update the playbook",
      ],
    },
  },
];

/* ------------------------------------------------------------ generated set */

const trackRequirements: Record<TrackId, string[]> = {
  frontend: [
    "Works at 360px and at 1440px",
    "Uses semantic HTML and visible focus states",
    "Explains the trade-off you accepted",
  ],
  backend: [
    "Handles the failure case, not just the happy path",
    "Validates input before using it",
    "Explains the data model you chose",
  ],
  data: [
    "Shows the query or transformation you used",
    "States the sample size and any exclusions",
    "Separates the finding from the recommendation",
  ],
  product: [
    "Names the user and the task",
    "Shows the decision you made and why",
    "Includes evidence or a test result",
  ],
  cyber: [
    "Works only inside written authorisation",
    "States the risk and the impact",
    "Recommends the fix in priority order",
  ],
};

const kindWord: Record<ActivityKind, string> = {
  quiz: "knowledge check",
  code: "build task",
  sql: "query task",
  grid: "spreadsheet task",
  order: "sequencing task",
  written: "written task",
  deliverable: "submission",
};

const rotation: ActivityKind[] = ["quiz", "written", "deliverable"];

function generatedActivity(trackId: TrackId, id: string, weekNumber: number, moduleIndex: number): Activity {
  const week = getWeeks(trackId)[weekNumber - 1];
  const moduleItem = week.modules[moduleIndex] ?? week.modules[0];
  const kind = rotation[(weekNumber + moduleIndex) % rotation.length];

  const base: Activity = {
    id,
    trackId,
    weekNumber,
    title: `Practise: ${decap(moduleItem.title)}`,
    summary: `Apply this week's ${kindWord[kind]} to ${decap(moduleItem.title)}.`,
    kind,
    minutes: 15,
    xp: 45,
    brief: `This is where ${decap(moduleItem.title)} stops being a concept. ${week.focus} Produce something a facilitator can review — a short answer with your reasoning, a link to work you did outside DILP, or both.`,
    requirements: trackRequirements[trackId],
  };

  if (kind === "quiz") {
    const questions: QuizQuestion[] = [
      quizFor(trackId, weekNumber * 3 + moduleIndex),
      quizFor(trackId, weekNumber * 3 + moduleIndex + 2),
    ];
    return {
      ...base,
      brief: `Two quick questions on ${week.theme.toLowerCase()}. Answer both, then read the explanations — that is where the value is.`,
      requirements: ["Answer both questions", "Score at least 1 of 2"],
      questions,
    };
  }

  if (kind === "written") {
    return {
      ...base,
      brief: `${week.focus} In 120 words or more, explain how you would apply ${decap(moduleItem.title)} in your project, and what you would check to know it worked.`,
      requirements: ["At least 120 words", ...trackRequirements[trackId].slice(0, 2)],
      deliverable: {
        label: "Your answer",
        placeholder: `How I would apply ${decap(moduleItem.title)}…`,
        helper: "Write it as if a facilitator will read it cold — name the decision, the reason and the check.",
      },
    };
  }

  return {
    ...base,
    brief: `${week.focus} Complete the work outside DILP using your usual tools, then submit a link here. Make sure the link is visible to your facilitator.`,
    requirements: ["A working link your facilitator can open", ...trackRequirements[trackId].slice(0, 2)],
    deliverable: {
      label: "Link to your work",
      placeholder:
        trackId === "product"
          ? "https://figma.com/file/…"
          : trackId === "data"
            ? "https://colab.research.google.com/…"
            : "https://github.com/your-name/…",
      helper: "Repositories, prototypes, notebooks and reports are all accepted.",
    },
  };
}

/* ------------------------------------------------------------------ lookup */

const cache = new Map<TrackId, Activity[]>();

export function getActivities(trackId: TrackId): Activity[] {
  const existing = cache.get(trackId);
  if (existing) return existing;

  const handAuthored = authored.filter((item) => item.trackId === trackId);
  const byId = new Map(handAuthored.map((item) => [item.id, item]));
  const weeks = getWeeks(trackId);

  weeks.forEach((week) => {
    practiceIdsFor(trackId, week.number).forEach((id, index) => {
      if (byId.has(id)) return;
      byId.set(id, generatedActivity(trackId, id, week.number, index));
    });
  });

  const list = [...byId.values()].sort(
    (a, b) => a.weekNumber - b.weekNumber || a.id.localeCompare(b.id),
  );
  cache.set(trackId, list);
  return list;
}

export function getActivity(trackId: TrackId, id: string): Activity | undefined {
  return getActivities(trackId).find((activity) => activity.id === id);
}

export function activityById(id: string): Activity | undefined {
  const tracks: TrackId[] = ["frontend", "backend", "data", "product", "cyber"];
  for (const track of tracks) {
    const match = getActivities(track).find((activity) => activity.id === id);
    if (match) return match;
  }
  return undefined;
}

export function activitiesForWeek(trackId: TrackId, weekNumber: number): Activity[] {
  return getActivities(trackId).filter((activity) => activity.weekNumber === weekNumber);
}

export const activityKindLabel = kindWord;
