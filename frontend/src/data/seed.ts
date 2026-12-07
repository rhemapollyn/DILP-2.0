import type { ActivityLogEntry, LearnerSnapshot } from "../types/learner";
import type { TrackId } from "../types/landing";
import { getWeeks, lessonsOfWeek } from "./curriculum";
import { getActivities } from "./practice";
import { getProjects } from "./projects";

export interface SnapshotProfile {
  name: string;
  email: string;
}

const defaultProfile: SnapshotProfile = {
  name: "Amara Okafor",
  email: "amara@example.com",
};

let logSequence = 0;

/** Builds one history row, dated relative to now so the demo always looks live. */
function logEntry(
  daysAgo: number,
  hour: number,
  kind: ActivityLogEntry["kind"],
  label: string,
  xp: number,
  coins: number,
  minutes?: number,
  detail?: string,
): ActivityLogEntry {
  const at = new Date();
  at.setDate(at.getDate() - daysAgo);
  at.setHours(hour, 15, 0, 0);
  logSequence += 1;
  return {
    id: `seed-${at.getTime()}-${logSequence}`,
    at: at.toISOString(),
    kind,
    label,
    detail,
    xp,
    coins,
    minutes,
  };
}

/**
 * Demo snapshot. Seeded learners land mid-week-2 with week 1 passed, which is
 * the state the approved dashboard frame shows (38% of Month 1, 12-day streak).
 */
export function createSnapshot(
  trackId: TrackId,
  seeded = true,
  profile: SnapshotProfile = defaultProfile,
): LearnerSnapshot {
  if (!seeded) {
    return {
      name: profile.name,
      email: profile.email,
      trackId,
      cohort: "Cohort 2",
      joined: new Date().toISOString().slice(0, 10),
      streak: 0,
      xp: 0,
      coins: 0,
      xpToday: 0,
      lessonsToday: 0,
      activitiesThisWeek: 0,
      assessmentsThisWeek: 0,
      completedLessons: [],
      completedActivities: [],
      reflections: {},
      assessments: {},
      bosses: {},
      projects: {},
      notificationsRead: [],
      activityLog: [],
    };
  }

  const weekOne = lessonsOfWeek(trackId, 1);
  const weekTwo = lessonsOfWeek(trackId, 2);
  const completedLessons = [...weekOne, ...weekTwo.slice(0, 3)].map((lesson) => lesson.id);

  const activities = getActivities(trackId).slice(0, 2).map((activity) => activity.id);
  const projects = getProjects(trackId);

  const seededLog: ActivityLogEntry[] = [
    logEntry(8, 18, "lesson", completedLessons[0]?.slice(0, 60) ?? "First lesson", 60, 10, 24,
      "Studied the opening lesson and wrote the reflection."),
    logEntry(6, 19, "practice", "Practice challenge submitted", 100, 5, 35,
      "Completed the guided exercise and submitted the result."),
    logEntry(4, 17, "assessment", "Week 1 assessment passed", 200, 25, 25,
      "Scored 92% — above the 80% pass mark."),
    logEntry(3, 20, "lesson", "Week 2 lessons started", 60, 10, 28),
    logEntry(1, 18, "lesson", "Lesson completed", 60, 10, 31),
    logEntry(0, 9, "lesson", "Lesson completed this morning", 30, 10, 22),
  ];

  return {
    name: profile.name,
    email: profile.email,
    trackId,
    cohort: "Cohort 2",
    joined: "2026-11-10",
    streak: 12,
    xp: 1450,
    coins: 120,
    xpToday: 30,
    lessonsToday: 0,
    activitiesThisWeek: 2,
    assessmentsThisWeek: 1,
    completedLessons,
    completedActivities: activities,
    reflections: {},
    assessments: {
      1: {
        score: 92,
        passed: true,
        attempts: 1,
        submittedAt: "2026-11-21",
        practical: "Submitted a responsive hero section with a keyboard-tested menu.",
      },
    },
    bosses: {},
    activityLog: seededLog,
    projects: {
      [projects[0].id]: {
        status: "in-progress",
        milestones: { scope: true, build: true },
      },
      [projects[1].id]: {
        status: "in-progress",
        milestones: { team: true, contract: false, integrate: false, review: false, submit: false },
        team: projects[1].team,
      },
    },
    notificationsRead: [],
  };
}

/**
 * The preconfigured Rhema demo history: the complete three-month programme.
 *
 * Every lesson in weeks 1–12 is finished, every weekly assessment is passed,
 * Boss Levels 1 and 2 are cleared, and the Month 3 final project is preloaded
 * and approved. Boss Level 3 itself is left ready to run so the demo can show
 * the final build executing, then the graduation and certificate flow.
 */
export function createDemoSnapshot(profile: {
  name: string;
  email: string;
  trackId: TrackId;
}): LearnerSnapshot {
  const trackId = profile.trackId;
  const weeks = getWeeks(trackId);
  const allLessons = weeks.flatMap((week) =>
    week.modules.flatMap((moduleItem) => moduleItem.lessons),
  );
  const completedLessons = allLessons.map((lesson) => lesson.id);

  const activities = getActivities(trackId).map((activity) => activity.id);
  const projects = getProjects(trackId);

  const scores = [94, 88, 92, 90, 86, 95, 91, 89, 93, 90, 96, 92];
  const assessments: LearnerSnapshot["assessments"] = {};
  for (let week = 1; week <= 12; week += 1) {
    assessments[week] = {
      score: scores[week - 1] ?? 90,
      passed: true,
      attempts: 1,
      submittedAt: `2026-${week <= 4 ? "09" : week <= 8 ? "10" : "11"}-${String(6 + ((week - 1) % 4) * 5).padStart(2, "0")}`,
      practical: "Submitted the week's practical task with notes on the decisions taken.",
    };
  }

  const lessonXp = allLessons.reduce((total, lesson) => total + lesson.xp, 0);
  const assessmentXp = Object.values(assessments).length * 200;
  const projectXp = projects.reduce((total, project) => total + project.xp, 0);
  const demoLog: ActivityLogEntry[] = [
    logEntry(22, 18, "lesson", "Week 1 lessons completed", 120, 20, 44,
      "Started the programme and set the weekly study rhythm."),
    logEntry(18, 19, "boss", "Boss Level 1 cleared", 600, 100, 120,
      "Foundation build reviewed and cleared by the facilitator."),
    logEntry(14, 18, "project", "Squad build submitted", 120, 40, 90,
      "Integration milestone delivered with the shared component contract."),
    logEntry(11, 19, "assessment", "Week 9 assessment passed", 200, 25, 25,
      "Scored 93% on the week 9 assessment."),
    logEntry(9, 17, "boss", "Boss Level 2 cleared", 800, 100, 120,
      "Development build cleared with a written walkthrough."),
    logEntry(6, 18, "lesson", "Mastery module lessons", 120, 20, 46),
    logEntry(4, 20, "practice", "Practice activities submitted", 100, 5, 40),
    logEntry(2, 19, "assessment", "Week 11 assessment passed", 200, 25, 30,
      "Scored 96% on the week 11 assessment."),
    logEntry(1, 18, "assessment", "Week 12 assessment passed", 200, 25, 28,
      "Final weekly assessment cleared."),
    logEntry(0, 8, "lesson", "Capstone lessons completed", 120, 20, 38,
      "Every lesson in the three-month programme is complete."),
  ];

  return {
    name: profile.name,
    email: profile.email,
    trackId,
    cohort: "Cohort 2",
    joined: "2026-09-02",
    streak: 58,
    xp: lessonXp + assessmentXp + projectXp + 1400,
    coins: 1240,
    xpToday: 60,
    lessonsToday: 3,
    activitiesThisWeek: 4,
    assessmentsThisWeek: 1,
    completedLessons,
    completedActivities: activities,
    reflections: {
      [completedLessons[0]]:
        "I can explain how the browser turns markup and styles into the page a learner sees.",
      [completedLessons[completedLessons.length - 1]]:
        "Documented the component decisions so a teammate can extend the build without me.",
    },
    assessments,
    bosses: {
      1: {
        passed: true,
        submittedAt: "2026-09-30",
        link: "https://github.com/rhema/dilp-month-1",
        note: "Month 1 foundation build reviewed and cleared by the facilitator.",
      },
      2: {
        passed: true,
        submittedAt: "2026-10-30",
        link: "https://github.com/rhema/dilp-month-2",
        note: "Month 2 application build cleared with a written walkthrough.",
      },
    },
    projects: Object.fromEntries(
      projects.map((project, index) => [
        project.id,
        {
          status: "passed" as const,
          link: `https://github.com/rhema/dilp-${project.id}`,
          submittedAt: `2026-${index === 0 ? "09" : index === 1 ? "10" : "11"}-${18 + index * 4}`,
          milestones: Object.fromEntries(project.milestones.map((item) => [item.id, true])),
          team: project.team,
        },
      ]),
    ),
    finalProject: {
      link: "https://github.com/rhema/dilp-capstone",
      submittedAt: "2026-11-29",
      status: "approved",
      score: 96,
      review:
        "Reviewed against the four-point rubric: component and state structure explained, responsive and accessible decisions justified, loading and error handling shown, and testing evidence supplied.",
      walkthrough:
        "1. The problem and who it is for\nThe community clinic books patients on one shared phone over a slow connection, so the page has to be small, keyboard usable and honest about failure.\n\n2. How the page is structured\nThe app is three React components — BookingForm, SlotPicker and ConfirmationPanel — with state held in a single useBooking hook. Each component receives props from that hook, so the confirmation panel never duplicates booking state.\n\n3. State and data fetching\nEvery request goes through fetch with a loading state and an error state, and a failed slot request shows a retry message instead of a blank screen. Pending requests are cancelled when the learner leaves the screen.\n\n4. Accessibility and responsive behaviour\nThe layout is responsive at 360px, every control has a label, focus is visible, and the confirmation panel is announced with aria-live. Contrast was checked against WCAG AA.\n\n5. Testing and performance\nI tested the flow with four people and a keyboard-only pass; Lighthouse scored 97 for accessibility and the bundle was measured at 84KB compressed. The next change would be optimistic slot locking.\n\nEvidence: https://github.com/rhema/dilp-capstone",
    },
    inventory: [
      { itemId: "accessory-headset", purchasedAt: "2026-09-20T10:00:00.000Z" },
      { itemId: "profile-frame", purchasedAt: "2026-10-02T10:00:00.000Z" },
      { itemId: "mascot-outfit", purchasedAt: "2026-10-12T10:00:00.000Z" },
    ],
    equipped: {
      accessory: "accessory-headset",
      frame: "profile-frame",
      outfit: "mascot-outfit",
    },
    notificationsRead: [],
    activityLog: demoLog,
  };
}
