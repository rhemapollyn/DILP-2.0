import type { TrackId, TrackTone } from "./landing";

/* ---------------------------------------------------------------- tracks */

export interface TrackMeta {
  id: TrackId;
  name: string;
  shortName: string;
  tone: TrackTone;
  tagline: string;
  months: { name: string; subtitle: string }[];
  skills: string[];
  workspace: string;
}

/* ------------------------------------------------------------ curriculum */

export type LessonKind = "reading" | "demo" | "check";

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export type LessonBlock =
  | { type: "text"; heading?: string; body: string }
  | {
      type: "video";
      youtubeId: string;
      title: string;
      duration: string;
      channel: string;
      description?: string;
      note: string;
    }
  | { type: "code"; filename: string; language: string; code: string; caption?: string }
  | { type: "diagram"; title: string; caption: string; trackId: TrackId }
  | { type: "callout"; tone: "info" | "success" | "warning"; title: string; body: string }
  | { type: "download"; name: string; meta: string; note: string }
  | { type: "reflect"; prompt: string; minChars: number; model: string }
  | { type: "quiz"; question: QuizQuestion };

export interface Lesson {
  id: string;
  moduleId: string;
  weekNumber: number;
  moduleNumber: number;
  index: number;
  title: string;
  kind: LessonKind;
  minutes: number;
  xp: number;
  objective: string;
  blocks: LessonBlock[];
}

export interface LearningModule {
  id: string;
  weekNumber: number;
  index: number;
  title: string;
  summary: string;
  minutes: number;
  lessons: Lesson[];
  practiceIds: string[];
}

export interface Week {
  number: number;
  month: number;
  theme: string;
  focus: string;
  modules: LearningModule[];
}

/* -------------------------------------------------------------- practice */

export type ActivityKind = "quiz" | "code" | "sql" | "grid" | "order" | "written" | "deliverable";

export interface Activity {
  id: string;
  trackId: TrackId;
  weekNumber: number;
  title: string;
  summary: string;
  kind: ActivityKind;
  minutes: number;
  xp: number;
  brief: string;
  requirements: string[];
  questions?: QuizQuestion[];
  code?: {
    language: string;
    filename: string;
    starter: string;
    /** Completed work used only by the demonstration account. */
    solution?: string;
    hint: string;
    checks: { label: string; mustInclude: string }[];
  };
  sheet?: {
    columns: string[];
    rows: string[][];
    /** Completed grid used only by the demonstration account. */
    solution?: string[][];
    tasks: { cell: string; label: string; expect: string }[];
  };
  order?: { items: string[]; correct: string[] };
  deliverable?: { label: string; placeholder: string; helper: string };
}

/* ----------------------------------------------------------- assessments */

export interface Assessment {
  weekNumber: number;
  title: string;
  minutes: number;
  passMark: number;
  xp: number;
  questions: QuizQuestion[];
  practical: { prompt: string; requirements: string[] };
}

/* ----------------------------------------------------------- boss levels */

export interface BossLevel {
  month: number;
  name: string;
  title: string;
  tagline: string;
  brief: string;
  problem: string;
  objectives: string[];
  requirements: string[];
  criteria: { label: string; weight: number }[];
  daysLeft: number;
  xp: number;
}

/* -------------------------------------------------------------- projects */

export interface ProjectMilestone {
  id: string;
  title: string;
  due: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  contribution: number;
  status: "accepted" | "pending";
  tone: TrackTone;
}

export interface Project {
  id: string;
  trackId: TrackId;
  title: string;
  kind: "solo" | "team";
  summary: string;
  brief: string;
  objectives: string[];
  requirements: string[];
  deliverableLabel: string;
  deliverableHelper: string;
  due: string;
  xp: number;
  milestones: ProjectMilestone[];
  team?: TeamMember[];
}

/* --------------------------------------------------------- gamification */

export type AchievementRule =
  | { kind: "lessons"; value: number }
  | { kind: "activities"; value: number }
  | { kind: "xp"; value: number }
  | { kind: "streak"; value: number }
  | { kind: "assessments"; value: number }
  | { kind: "bosses"; value: number }
  | { kind: "projects"; value: number };

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: "flame" | "star" | "trophy" | "target" | "rocket" | "shield" | "book" | "sparkles";
  xp: number;
  rule: AchievementRule;
}

export interface Quest {
  id: string;
  label: string;
  scope: "daily" | "weekly";
  target: number;
  unit: "xp" | "lesson" | "activity" | "assessment";
  reward: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  xp: number;
  track: string;
  rank: number;
  isYou?: boolean;
  tone: TrackTone;
  level?: number;
  achievements?: number;
  gender?: "female" | "male";
}

export interface AppNotification {
  id: string;
  kind: "assessment" | "project" | "achievement" | "announcement";
  title: string;
  body: string;
  time: string;
}

export interface Deadline {
  id: string;
  title: string;
  detail: string;
  when: string;
  tone: "peach" | "blue" | "mint";
  to: string;
  /** Everything the detail panel needs, so no deadline is a dead end. */
  course?: string;
  module?: string;
  description?: string;
  /** ISO date the work is due. */
  due?: string;
  requirements?: string[];
  materials?: { label: string; to: string }[];
  action?: string;
}

/* ------------------------------------------------------------ activity log */

export type ActivityLogKind =
  | "lesson"
  | "practice"
  | "assessment"
  | "boss"
  | "project"
  | "session"
  | "graduation";

/** One recorded event, written whenever the learner earns XP or coins. */
export interface ActivityLogEntry {
  id: string;
  /** ISO timestamp of when the event was recorded. */
  at: string;
  kind: ActivityLogKind;
  label: string;
  detail?: string;
  xp: number;
  coins: number;
  minutes?: number;
}

/* ---------------------------------------------------------- coin rewards */

export type RewardActivity =
  | "lesson"
  | "practice"
  | "assessment"
  | "boss"
  | "achievement"
  | "project"
  | "graduation"
  | "weekly-milestone"
  | "module"
  | "course"
  | "streak";

/** One committed coin movement. ``key`` is the idempotency key for its activity. */
export interface CoinTransaction {
  id: string;
  key: string;
  at: string;
  amount: number;
  reason: string;
  activity: RewardActivity;
  refId?: string;
  balanceAfter: number;
}

/** A reward that was just committed, used to drive the coin-flight animation. */
export interface CoinRewardEvent {
  id: string;
  amount: number;
  reason: string;
  activity: RewardActivity;
  balance: number;
  origin?: { x: number; y: number };
}

/* -------------------------------------------------------------- progress */
export interface FinalProjectSubmission {
  link: string;
  walkthrough: string;
  submittedAt: string;
  status: "submitted" | "approved";
  score?: number;
  review?: string;
}

export interface AssessmentResult {
  score: number;
  passed: boolean;
  attempts: number;
  submittedAt: string;
  practical: string;
}

export interface BossResult {
  passed: boolean;
  submittedAt: string;
  link: string;
  note: string;
}

export interface ProjectProgress {
  status: "not-started" | "in-progress" | "submitted" | "passed";
  link?: string;
  submittedAt?: string;
  milestones: Record<string, boolean>;
  team?: TeamMember[];
}

export interface GraduationRecord {
  submittedAt: string;
  certificateId: string;
  score: number;
  evidence: string;
  isDemo: boolean;
}

/* ------------------------------------------------------------- inventory */

export interface InventoryEntry {
  itemId: string;
  purchasedAt: string;
  /** Consumables keep a remaining count; cosmetics use `equippedSlot`. */
  uses?: number;
}

export interface LearnerSnapshot {
  name: string;
  email: string;
  trackId: TrackId;
  cohort: string;
  joined: string;
  streak: number;
  xp: number;
  coins?: number;
  xpToday: number;
  lessonsToday: number;
  activitiesThisWeek: number;
  assessmentsThisWeek: number;
  completedLessons: string[];
  completedActivities: string[];
  reflections: Record<string, string>;
  assessments: Record<number, AssessmentResult>;
  bosses: Record<number, BossResult>;
  projects: Record<string, ProjectProgress>;
  notificationsRead: string[];
  /** Append-only record of what the learner actually did, newest last. */
  activityLog: ActivityLogEntry[];
  /** Every coin movement, one row per verified activity (idempotent by key). */
  coinLedger?: CoinTransaction[];
  /** The Month 3 final project, submitted after Boss Level 3. */
  finalProject?: FinalProjectSubmission;
  graduation?: GraduationRecord;
  /** Purchased and chest-granted items. */
  inventory?: InventoryEntry[];
  /** Which owned cosmetic is active per slot (frame, theme, outfit...). */
  equipped?: Record<string, string>;
  /** Chests already opened, so a milestone pays once. */
  chestsOpened?: string[];
}

export type WeekState = "done" | "current" | "open" | "locked";
