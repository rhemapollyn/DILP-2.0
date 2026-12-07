import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info } from "lucide-react";

import { achievements, notifications, quests } from "../data/gamification";
import { getWeeks, lessonsOfMonth, lessonsOfWeek } from "../data/curriculum";
import { createDemoSnapshot, createSnapshot } from "../data/seed";
import { commitReward, commitSpend, makeTransaction, normalizeLedger } from "../data/rewards";
import { chests, itemById } from "../data/store";
import type { ChestDefinition } from "../data/store";
import { evaluateGraduation, graduationExercises } from "../data/graduation";
import { trackMeta } from "../data/tracks";
import type { TrackMeta, WeekState } from "../types/learner";
import type {
  Achievement,
  Activity,
  ActivityLogEntry,
  ActivityLogKind,
  Assessment,
  BossLevel,
  CoinRewardEvent,
  CoinTransaction,
  FinalProjectSubmission,
  GraduationRecord,
  InventoryEntry,
  LearnerSnapshot,
  Lesson,
  Project,
  ProjectProgress,
  Quest,
  RewardActivity,
  TeamMember,
} from "../types/learner";
import type { TrackId } from "../types/landing";

import { learnerStorageKey, useAuth } from "./auth";

const XP_PER_LEVEL = 400;
const GUEST_STORAGE_KEY = "dilp.learner.guest";

const trackIds: TrackId[] = ["frontend", "backend", "data", "product", "cyber"];

interface Toast {
  id: number;
  message: string;
  tone: "success" | "info";
}

export interface QuestProgress extends Quest {
  value: number;
  done: boolean;
}

export interface AchievementProgress extends Achievement {
  unlocked: boolean;
  progress: number;
}

export interface LevelInfo {
  level: number;
  start: number;
  next: number;
  percent: number;
}

export interface LearnerContextValue {
  snapshot: LearnerSnapshot;
  trackId: TrackId;
  track: TrackMeta;
  weeks: ReturnType<typeof getWeeks>;
  level: LevelInfo;
  currentWeek: number;
  currentMonth: number;
  monthProgress: number;
  overallProgress: number;
  completedCount: number;
  totalLessons: number;
  nextLesson: Lesson | undefined;
  weekState: (weekNumber: number) => WeekState;
  weekCompletion: (weekNumber: number) => number;
  lessonDone: (lessonId: string) => boolean;
  activityDone: (activityId: string) => boolean;
  completeLesson: (lesson: Lesson) => void;
  completeActivity: (activity: Activity) => void;
  saveReflection: (lessonId: string, text: string) => void;
  reflectionFor: (lessonId: string) => string;
  assessmentResult: (weekNumber: number) => LearnerSnapshot["assessments"][number] | undefined;
  submitAssessment: (assessment: Assessment, correct: number, practical: string) => boolean;
  bossResult: (month: number) => LearnerSnapshot["bosses"][number] | undefined;
  bossUnlocked: (month: number) => boolean;
  bossReady: (month: number) => boolean;
  submitBoss: (level: BossLevel, link: string, note: string) => void;
  projectProgress: (projectId: string) => ProjectProgress;
  startProject: (projectId: string) => void;
  reopenProject: (projectId: string) => void;
  toggleMilestone: (projectId: string, milestoneId: string) => void;
  submitProject: (project: Project, link: string) => void;
  inviteMember: (projectId: string, email: string) => void;
  acceptMember: (projectId: string, memberId: string) => void;
  questProgress: QuestProgress[];
  achievementProgress: AchievementProgress[];
  /** Recorded history behind the dashboard statistics. */
  activityLog: ActivityLogEntry[];
  /** Append-only wallet history; one row per verified reward key. */
  coinLedger: CoinTransaction[];
  /** The reward that was just committed, used to fly coins to the balance. */
  rewardEvent: CoinRewardEvent | null;
  clearRewardEvent: () => void;
  walletOpen: boolean;
  setWalletOpen: (open: boolean) => void;
  finalProject?: FinalProjectSubmission;
  submitFinalProject: (
    link: string,
    walkthrough: string,
  ) => { approved: boolean; reasons: string[] };
  /** Commits a coin reward exactly once per key. Returns the amount paid. */
  awardCoins: (input: {
    key: string;
    activity: RewardActivity;
    reason: string;
    refId?: string;
    silent?: boolean;
  }) => number;
  /* ------------------------------------------------------------ store */
  inventory: InventoryEntry[];
  equipped: Record<string, string>;
  ownedItem: (itemId: string) => boolean;
  itemUses: (itemId: string) => number;
  purchaseItem: (itemId: string) => { ok: boolean; error?: string };
  equipItem: (itemId: string) => void;
  useItem: (itemId: string) => boolean;
  chestProgress: (chestId: string) => { earned: number; target: number; ready: boolean; opened: boolean };
  claimChest: (chestId: string) => { ok: boolean; error?: string };
  unreadNotifications: number;
  markNotificationsRead: () => void;
  switchTrack: (next: TrackId) => void;
  graduated: boolean;
  graduation?: GraduationRecord;
  recordGraduation: (record: Omit<GraduationRecord, "submittedAt">) => void;
  resetDemo: () => void;
  previewGate: (month: number) => void;
  toast: (message: string, tone?: Toast["tone"]) => void;
}

const LearnerContext = createContext<LearnerContextValue | null>(null);

function loadSnapshot(
  storageKey: string,
  profile: { trackId: TrackId; name: string; email: string },
  isDemo = false,
): LearnerSnapshot {
  // Only the demo account is born with a history. A normal account with no
  // saved snapshot begins at week 1 with nothing completed.
  const seed = () =>
    isDemo ? createDemoSnapshot(profile) : createSnapshot(profile.trackId, false, profile);
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return seed();
    const parsed = JSON.parse(raw) as LearnerSnapshot;
    if (!parsed || !trackIds.includes(parsed.trackId)) return seed();
    const base = createSnapshot(parsed.trackId, false, profile);
    return normalizeLedger({
      ...base,
      ...parsed,
      name: profile.name,
      email: profile.email,
      reflections: parsed.reflections ?? {},
      assessments: parsed.assessments ?? {},
      bosses: parsed.bosses ?? {},
      projects: parsed.projects ?? {},
      notificationsRead: parsed.notificationsRead ?? [],
      inventory: parsed.inventory ?? [],
      equipped: parsed.equipped ?? {},
      chestsOpened: parsed.chestsOpened ?? [],
      /* Records written before the activity log existed keep the seed's history. */
      activityLog: parsed.activityLog?.length ? parsed.activityLog : base.activityLog,
    });
  } catch {
    return seed();
  }
}

function milestoneDefaults(project: Project): Record<string, boolean> {
  return Object.fromEntries(project.milestones.map((milestone) => [milestone.id, false]));
}

let logCounter = 0;

/** One recorded reward event. Only called when something was actually earned. */
function rewardEntry(
  kind: ActivityLogKind,
  label: string,
  xp: number,
  coins: number,
  detail?: string,
  minutes?: number,
): ActivityLogEntry {
  logCounter += 1;
  return {
    id: `evt-${Date.now().toString(36)}-${logCounter}`,
    at: new Date().toISOString(),
    kind,
    label,
    detail,
    xp,
    coins,
    minutes,
  };
}

function withEntry(current: LearnerSnapshot, entry: ActivityLogEntry): ActivityLogEntry[] {
  return [...(current.activityLog ?? []), entry].slice(-600);
}

export function LearnerProvider({ children }: { children: ReactNode }) {
  const { account } = useAuth();
  const profile = useMemo(
    () => ({
      trackId: account?.trackId ?? ("frontend" as TrackId),
      name: account?.name ?? "Learner",
      email: account?.email ?? "learner@example.com",
    }),
    [account],
  );
  /** Every account keeps its own progress key, so signing out never mixes learners. */
  const storageKey = account ? learnerStorageKey(account.id) : GUEST_STORAGE_KEY;
  const [snapshot, setSnapshot] = useState<LearnerSnapshot>(() =>
    loadSnapshot(storageKey, profile, account?.plan === "demo"),
  );
  const [toasts, setToasts] = useState<Toast[]>([]);
  const snapshotRef = useRef(snapshot);
  const [rewardEvent, setRewardEvent] = useState<CoinRewardEvent | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);

  /**
   * Single writer for earned progress. It reads the newest snapshot so two
   * rewards committed in the same tick cannot overwrite each other.
   */
  const update = useCallback((mutate: (current: LearnerSnapshot) => LearnerSnapshot) => {
    const next = mutate(snapshotRef.current);
    if (next === snapshotRef.current) return;
    snapshotRef.current = next;
    setSnapshot(next);
  }, []);

  const awardCoins = useCallback(
    (input: {
      key: string;
      activity: RewardActivity;
      reason: string;
      refId?: string;
      silent?: boolean;
    }) => {
      const current = snapshotRef.current;
      if ((current.coinLedger ?? []).some((row) => row.key === input.key)) return 0;
      const { snapshot: next, transaction } = commitReward(current, input);
      if (!transaction) return 0;
      snapshotRef.current = next;
      setSnapshot(next);
      if (!input.silent) {
        setRewardEvent({
          id: transaction.id,
          amount: transaction.amount,
          reason: transaction.reason,
          activity: transaction.activity,
          balance: next.coins ?? 0,
        });
      }
      return transaction.amount;
    },
    [],
  );

  const clearRewardEvent = useCallback(() => setRewardEvent(null), []);

  const trackId = snapshot.trackId;
  const track = trackMeta[trackId];
  const weeks = useMemo(() => getWeeks(trackId), [trackId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(snapshot));
    } catch {
      /* storage can be unavailable; the demo still works in memory */
    }
  }, [snapshot, storageKey]);

  const toast = useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const currentWeek = useMemo(() => {
    for (let week = 1; week <= 12; week += 1) {
      if (!snapshot.assessments[week]?.passed) return week;
    }
    return 12;
  }, [snapshot.assessments]);

  const currentMonth = Math.min(3, Math.ceil(currentWeek / 4));

  const monthLessons = useMemo(
    () => lessonsOfMonth(trackId, currentMonth),
    [trackId, currentMonth],
  );

  const completedCount = snapshot.completedLessons.length;

  const monthCompleted = monthLessons.filter((lesson) =>
    snapshot.completedLessons.includes(lesson.id),
  ).length;

  const totalLessons = weeks.reduce(
    (total, week) => total + week.modules.reduce((sum, item) => sum + item.lessons.length, 0),
    0,
  );

  const monthProgress = monthLessons.length
    ? Math.round((monthCompleted / monthLessons.length) * 100)
    : 0;
  const overallProgress = snapshot.graduation
    ? 100
    : totalLessons
      ? Math.round((completedCount / totalLessons) * 100)
      : 0;

  const nextLesson = useMemo(() => {
    const week = weeks.find((item) => item.number === currentWeek) ?? weeks[0];
    const candidates = week.modules.flatMap((item) => item.lessons);
    return candidates.find((lesson) => !snapshot.completedLessons.includes(lesson.id));
  }, [weeks, currentWeek, snapshot.completedLessons]);

  const level = useMemo<LevelInfo>(() => {
    const value = Math.max(1, Math.floor(snapshot.xp / XP_PER_LEVEL) + 1);
    const start = (value - 1) * XP_PER_LEVEL;
    const next = value * XP_PER_LEVEL;
    return {
      level: value,
      start,
      next,
      percent: Math.min(100, Math.round(((snapshot.xp - start) / (next - start)) * 100)),
    };
  }, [snapshot.xp]);

  const weekState = useCallback(
    (weekNumber: number): WeekState => {
      if (snapshot.assessments[weekNumber]?.passed) return "done";
      const unlocked = weekNumber === 1 || snapshot.assessments[weekNumber - 1]?.passed;
      if (!unlocked) return "locked";
      return weekNumber === currentWeek ? "current" : "open";
    },
    [snapshot.assessments, currentWeek],
  );

  const weekCompletion = useCallback(
    (weekNumber: number) => {
      const lessons = lessonsOfWeek(trackId, weekNumber);
      const done = lessons.filter((lesson) => snapshot.completedLessons.includes(lesson.id)).length;
      return lessons.length ? Math.round((done / lessons.length) * 100) : 0;
    },
    [trackId, snapshot.completedLessons],
  );

  const lessonDone = useCallback(
    (lessonId: string) => snapshot.completedLessons.includes(lessonId),
    [snapshot.completedLessons],
  );

  const activityDone = useCallback(
    (activityId: string) => snapshot.completedActivities.includes(activityId),
    [snapshot.completedActivities],
  );

  const completeLesson = useCallback(
    (lesson: Lesson) => {
      let event: CoinRewardEvent | null = null;
      update((current) => {
        if (current.completedLessons.includes(lesson.id)) return current;
        const advanced: LearnerSnapshot = {
          ...current,
          completedLessons: [...current.completedLessons, lesson.id],
          xp: current.xp + lesson.xp,
          xpToday: current.xpToday + lesson.xp,
          lessonsToday: current.lessonsToday + 1,
          streak: Math.max(current.streak, 1),
        };
        const rewarded = commitReward(advanced, {
          key: `lesson:${lesson.id}`,
          activity: "lesson",
          reason: lesson.title,
          refId: lesson.id,
        });
        if (rewarded.transaction) {
          event = {
            id: rewarded.transaction.id,
            amount: rewarded.transaction.amount,
            reason: rewarded.transaction.reason,
            activity: rewarded.transaction.activity,
            balance: rewarded.snapshot.coins ?? 0,
          };
        }
        return {
          ...rewarded.snapshot,
          activityLog: withEntry(
            rewarded.snapshot,
            rewardEntry(
              "lesson",
              lesson.title,
              lesson.xp,
              rewarded.transaction?.amount ?? 0,
              `Week ${lesson.weekNumber} · ${lesson.minutes} minute lesson`,
              lesson.minutes,
            ),
          ),
        };
      });
      if (event !== null) setRewardEvent(event);
      toast(`Lesson complete · +${lesson.xp} XP`);
    },
    [toast, update],
  );

  const completeActivity = useCallback(
    (activity: Activity) => {
      let event: CoinRewardEvent | null = null;
      update((current) => {
        if (current.completedActivities.includes(activity.id)) return current;
        const advanced: LearnerSnapshot = {
          ...current,
          completedActivities: [...current.completedActivities, activity.id],
          xp: current.xp + activity.xp,
          xpToday: current.xpToday + activity.xp,
          activitiesThisWeek: current.activitiesThisWeek + 1,
        };
        const rewarded = commitReward(advanced, {
          key: `practice:${activity.id}`,
          activity: "practice",
          reason: activity.title,
          refId: activity.id,
        });
        if (rewarded.transaction) {
          event = {
            id: rewarded.transaction.id,
            amount: rewarded.transaction.amount,
            reason: rewarded.transaction.reason,
            activity: rewarded.transaction.activity,
            balance: rewarded.snapshot.coins ?? 0,
          };
        }
        return {
          ...rewarded.snapshot,
          activityLog: withEntry(
            rewarded.snapshot,
            rewardEntry(
              "practice",
              activity.title,
              activity.xp,
              rewarded.transaction?.amount ?? 0,
              `Week ${activity.weekNumber} practice · submitted`,
              activity.minutes,
            ),
          ),
        };
      });
      if (event !== null) setRewardEvent(event);
      toast(`Practice submitted · +${activity.xp} XP`);
    },
    [toast, update],
  );

  const saveReflection = useCallback((lessonId: string, text: string) => {
    setSnapshot((current) => ({
      ...current,
      reflections: { ...current.reflections, [lessonId]: text },
    }));
  }, []);

  const reflectionFor = useCallback(
    (lessonId: string) => snapshot.reflections[lessonId] ?? "",
    [snapshot.reflections],
  );

  const assessmentResult = useCallback(
    (weekNumber: number) => snapshot.assessments[weekNumber],
    [snapshot.assessments],
  );

  const submitAssessment = useCallback(
    (assessment: Assessment, correct: number, practical: string) => {
      const total = assessment.questions.length;
      const score = Math.round((correct / total) * 100);
      const passed = score >= assessment.passMark && practical.trim().length >= 30;
      const previousPassed = Boolean(snapshotRef.current.assessments[assessment.weekNumber]?.passed);
      let event: CoinRewardEvent | null = null;

      update((current) => {
        const alreadyPassed = Boolean(current.assessments[assessment.weekNumber]?.passed);
        const advanced: LearnerSnapshot = {
          ...current,
          xp: passed && !alreadyPassed ? current.xp + assessment.xp : current.xp,
          xpToday: passed && !alreadyPassed ? current.xpToday + assessment.xp : current.xpToday,
          assessmentsThisWeek: passed
            ? current.assessmentsThisWeek + 1
            : current.assessmentsThisWeek,
          assessments: {
            ...current.assessments,
            [assessment.weekNumber]: {
              score,
              passed,
              attempts: (current.assessments[assessment.weekNumber]?.attempts ?? 0) + 1,
              submittedAt: new Date().toISOString().slice(0, 10),
              practical,
            },
          },
        };

        let rewarded: { snapshot: LearnerSnapshot; transaction?: CoinTransaction } = {
          snapshot: advanced,
        };
        if (passed) {
          rewarded = commitReward(advanced, {
            key: `assessment:${assessment.weekNumber}`,
            activity: "assessment",
            reason: `Week ${assessment.weekNumber} assessment passed`,
            refId: String(assessment.weekNumber),
          });
        }
        if (rewarded.transaction) {
          event = {
            id: rewarded.transaction.id,
            amount: rewarded.transaction.amount,
            reason: rewarded.transaction.reason,
            activity: rewarded.transaction.activity,
            balance: rewarded.snapshot.coins ?? 0,
          };
        }

        return {
          ...rewarded.snapshot,
          activityLog: withEntry(
            rewarded.snapshot,
            rewardEntry(
              "assessment",
              `${assessment.title} — ${score}%`,
              passed && !alreadyPassed ? assessment.xp : 0,
              rewarded.transaction?.amount ?? 0,
              passed
                ? `Passed against the ${assessment.passMark}% pass mark.`
                : `Below the ${assessment.passMark}% pass mark. Attempt ${(current.assessments[assessment.weekNumber]?.attempts ?? 0) + 1}.`,
              assessment.minutes,
            ),
          ),
        };
      });

      if (event !== null) setRewardEvent(event);
      if (passed) {
        toast(
          previousPassed
            ? "Assessment resubmitted — still passing"
            : `Week ${assessment.weekNumber} passed · +${assessment.xp} XP`,
        );
      } else {
        toast("Not a pass yet — read the feedback and retry", "info");
      }
      return passed;
    },
    [toast, update],
  );

  const bossResult = useCallback(
    (month: number) => snapshot.bosses[month],
    [snapshot.bosses],
  );

  const bossUnlocked = useCallback(
    (month: number) => (month === 1 ? true : Boolean(snapshot.bosses[month - 1]?.passed)),
    [snapshot.bosses],
  );

  const bossReady = useCallback(
    (month: number) => Boolean(snapshot.assessments[month * 4]?.passed),
    [snapshot.assessments],
  );

  const submitBoss = useCallback(
    (level: BossLevel, link: string, note: string) => {
      let event: CoinRewardEvent | null = null;
      update((current) => {
        const already = Boolean(current.bosses[level.month]?.passed);
        const advanced: LearnerSnapshot = {
          ...current,
          xp: already ? current.xp : current.xp + level.xp,
          xpToday: already ? current.xpToday : current.xpToday + level.xp,
          bosses: {
            ...current.bosses,
            [level.month]: {
              passed: true,
              submittedAt: new Date().toISOString().slice(0, 10),
              link,
              note,
            },
          },
        };
        const rewarded = commitReward(advanced, {
          key: `boss:${level.month}`,
          activity: "boss",
          reason: `Boss Level ${level.month} — ${level.name}`,
          refId: String(level.month),
        });
        if (rewarded.transaction) {
          event = {
            id: rewarded.transaction.id,
            amount: rewarded.transaction.amount,
            reason: rewarded.transaction.reason,
            activity: rewarded.transaction.activity,
            balance: rewarded.snapshot.coins ?? 0,
          };
        }
        return {
          ...rewarded.snapshot,
          activityLog: withEntry(
            rewarded.snapshot,
            rewardEntry(
              "boss",
              `Boss Level ${level.month} — ${level.name}`,
              already ? 0 : level.xp,
              rewarded.transaction?.amount ?? 0,
              "Boss submission recorded.",
            ),
          ),
        };
      });
      if (event !== null) setRewardEvent(event);
      toast(`Boss Level cleared · +${level.xp} XP`);
    },
    [toast, update],
  );

  const projectProgress = useCallback(
    (projectId: string): ProjectProgress =>
      snapshot.projects[projectId] ?? { status: "not-started", milestones: {} },
    [snapshot.projects],
  );

  const startProject = useCallback((projectId: string) => {
    setSnapshot((current) => {
      const existing = current.projects[projectId];
      if (existing && existing.status !== "not-started") return current;
      return {
        ...current,
        projects: {
          ...current.projects,
          [projectId]: {
            status: "in-progress",
            milestones: existing?.milestones ?? {},
            team: existing?.team,
          },
        },
      };
    });
  }, []);

  const reopenProject = useCallback((projectId: string) => {
    setSnapshot((current) => {
      const existing = current.projects[projectId];
      if (!existing) return current;
      return {
        ...current,
        projects: {
          ...current.projects,
          [projectId]: { ...existing, status: "in-progress" },
        },
      };
    });
  }, []);

  const toggleMilestone = useCallback((projectId: string, milestoneId: string) => {
    setSnapshot((current) => {
      const existing = current.projects[projectId] ?? { status: "in-progress", milestones: {} };
      return {
        ...current,
        projects: {
          ...current.projects,
          [projectId]: {
            ...existing,
            status: existing.status === "not-started" ? "in-progress" : existing.status,
            milestones: {
              ...existing.milestones,
              [milestoneId]: !existing.milestones[milestoneId],
            },
          },
        },
      };
    });
  }, []);

  const submitProject = useCallback(
    (project: Project, link: string) => {
      setSnapshot((current) => {
        const existing = current.projects[project.id];
        const already = existing?.status === "submitted" || existing?.status === "passed";
        return {
          ...current,
          xp: already ? current.xp : current.xp + project.xp,
          xpToday: already ? current.xpToday : current.xpToday + project.xp,
          projects: {
            ...current.projects,
            [project.id]: {
              status: "submitted",
              link,
              submittedAt: new Date().toISOString().slice(0, 10),
              milestones: existing?.milestones ?? milestoneDefaults(project),
              team: existing?.team,
            },
          },
          activityLog: withEntry(
            current,
            rewardEntry(
              "project",
              `${project.title} — submitted`,
              already ? 0 : project.xp,
              0,
              "Project submission recorded for review.",
            ),
          ),
        };
      });
      toast(`Project submitted · +${project.xp} XP`);
    },
    [toast],
  );

  const inviteMember = useCallback(
    (projectId: string, email: string) => {
      const localPart = email.split("@")[0] ?? "Teammate";
      const name = localPart
        .split(/[._-]/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
      const member: TeamMember = {
        id: `invite-${Date.now()}`,
        name: name || "Teammate",
        role: "Collaborator",
        contribution: 0,
        status: "pending",
        tone: "mint",
      };
      setSnapshot((current) => {
        const existing = current.projects[projectId] ?? { status: "in-progress", milestones: {} };
        const team = existing.team ?? [];
        return {
          ...current,
          projects: {
            ...current.projects,
            [projectId]: { ...existing, team: [...team, member] },
          },
        };
      });
      toast(`Invite sent to ${email}`, "info");
    },
    [toast],
  );

  const acceptMember = useCallback((projectId: string, memberId: string) => {
    setSnapshot((current) => {
      const existing = current.projects[projectId];
      if (!existing?.team) return current;
      return {
        ...current,
        projects: {
          ...current.projects,
          [projectId]: {
            ...existing,
            team: existing.team.map((member) =>
              member.id === memberId ? { ...member, status: "accepted" as const } : member,
            ),
          },
        },
      };
    });
  }, []);

  const questProgress = useMemo<QuestProgress[]>(() => {
    const valueFor = (unit: Quest["unit"]) => {
      if (unit === "xp") return snapshot.xpToday;
      if (unit === "lesson") return snapshot.lessonsToday;
      if (unit === "activity") return snapshot.activitiesThisWeek;
      return snapshot.assessmentsThisWeek;
    };

    return quests.map((quest) => {
      const value = Math.min(quest.target, valueFor(quest.unit));
      return { ...quest, value, done: value >= quest.target };
    });
  }, [snapshot.xpToday, snapshot.lessonsToday, snapshot.activitiesThisWeek, snapshot.assessmentsThisWeek]);

  const achievementProgress = useMemo<AchievementProgress[]>(() => {
    const passedAssessments = Object.values(snapshot.assessments).filter((item) => item.passed).length;
    const passedBosses = Object.values(snapshot.bosses).filter((item) => item.passed).length;
    const submittedProjects = Object.values(snapshot.projects).filter(
      (item) => item.status === "submitted" || item.status === "passed",
    ).length;

    return achievements.map((achievement) => {
      let value = 0;
      if (achievement.rule.kind === "lessons") value = snapshot.completedLessons.length;
      if (achievement.rule.kind === "activities") value = snapshot.completedActivities.length;
      if (achievement.rule.kind === "xp") value = snapshot.xp;
      if (achievement.rule.kind === "streak") value = snapshot.streak;
      if (achievement.rule.kind === "assessments") value = passedAssessments;
      if (achievement.rule.kind === "bosses") value = passedBosses;
      if (achievement.rule.kind === "projects") value = submittedProjects;

      return {
        ...achievement,
        unlocked: value >= achievement.rule.value,
        progress: Math.min(100, Math.round((value / achievement.rule.value) * 100)),
      };
    });
  }, [snapshot]);

  /**
   * Backfills rewards for conditions that were already met: every unlocked
   * badge and every completed week is paid once, silently, so loading the app
   * never triggers a flood of coin animations. The ledger key makes it
   * idempotent across refreshes.
   */
  useEffect(() => {
    if (!snapshot.coinLedger) return;
    for (const badge of achievementProgress) {
      if (!badge.unlocked) continue;
      awardCoins({
        key: `achievement:${badge.id}`,
        activity: "achievement",
        reason: `Badge unlocked — ${badge.name}`,
        refId: badge.id,
        silent: true,
      });
    }
    for (const week of weeks) {
      const lessons = lessonsOfWeek(trackId, week.number);
      if (!lessons.length) continue;
      const complete = lessons.every((lesson) => snapshot.completedLessons.includes(lesson.id));
      if (!complete) continue;
      awardCoins({
        key: `week:${week.number}`,
        activity: "weekly-milestone",
        reason: `Week ${week.number} complete`,
        refId: String(week.number),
        silent: true,
      });
    }

    for (const week of weeks) {
      for (const moduleItem of week.modules) {
        if (!moduleItem.lessons.length) continue;
        const complete = moduleItem.lessons.every((lesson) =>
          snapshot.completedLessons.includes(lesson.id),
        );
        if (!complete) continue;
        awardCoins({
          key: `module:${moduleItem.id}`,
          activity: "module",
          reason: `Module complete — ${moduleItem.title}`,
          refId: moduleItem.id,
          silent: true,
        });
      }
    }

    if (snapshot.streak >= 7) {
      awardCoins({
        key: "streak:7",
        activity: "streak",
        reason: "Seven-day learning streak",
        refId: "7",
        silent: true,
      });
    }

    const fullyCompleteWeeks = weeks.filter((week) => {
      const lessons = week.modules.flatMap((moduleItem) => moduleItem.lessons);
      return lessons.length > 0 && lessons.every((lesson) => snapshot.completedLessons.includes(lesson.id));
    }).length;
    if (fullyCompleteWeeks >= weeks.length) {
      awardCoins({
        key: `course:${trackId}`,
        activity: "course",
        reason: "Entire course completed",
        refId: trackId,
        silent: true,
      });
    }
  }, [achievementProgress, snapshot.coinLedger, snapshot.completedLessons, snapshot.streak, trackId, weeks, awardCoins]);

  /* ------------------------------------------------------------- store */

  const inventory = snapshot.inventory ?? [];
  const equipped = snapshot.equipped ?? {};

  const ownedItem = useCallback(
    (itemId: string) => inventory.some((entry) => entry.itemId === itemId),
    [inventory],
  );

  const itemUses = useCallback(
    (itemId: string) => inventory.find((entry) => entry.itemId === itemId)?.uses ?? 0,
    [inventory],
  );

  const purchaseItem = useCallback(
    (itemId: string) => {
      const item = itemById(itemId);
      if (!item) return { ok: false, error: "That item is no longer in the store." };
      if (item.chestOnly) return { ok: false, error: "This item only comes from a treasure chest." };

      let outcome: { ok: boolean; error?: string } = { ok: true };
      update((current) => {
        const owned = (current.inventory ?? []).some((entry) => entry.itemId === item.id);
        if (owned && item.kind !== "consumable") {
          outcome = { ok: false, error: "You already own this item." };
          return current;
        }
        const spent = commitSpend(current, {
          itemId: item.id,
          price: item.price,
          reason: `Store — ${item.name}`,
        });
        if (!spent.transaction) {
          outcome = { ok: false, error: spent.error ?? "That purchase could not be completed." };
          return current;
        }

        const next = [...(current.inventory ?? [])];
        const index = next.findIndex((entry) => entry.itemId === item.id);
        if (index >= 0) {
          next[index] = {
            ...next[index],
            uses: (next[index].uses ?? 0) + (item.grants ?? 1),
          };
        } else {
          next.push({
            itemId: item.id,
            purchasedAt: new Date().toISOString(),
            uses: item.kind === "consumable" ? item.grants ?? 1 : undefined,
          });
        }

        return { ...spent.snapshot, inventory: next };
      });

      if (outcome.ok) toast(`Purchased — ${item.name}`);
      else toast(outcome.error ?? "Purchase failed", "info");
      return outcome;
    },
    [toast, update],
  );

  const equipItem = useCallback(
    (itemId: string) => {
      const item = itemById(itemId);
      if (!item?.slot) return;
      update((current) => {
        const owned = (current.inventory ?? []).some((entry) => entry.itemId === itemId);
        if (!owned) return current;
        const equippedNow = current.equipped ?? {};
        const next = { ...equippedNow };
        if (next[item.slot!] === itemId) delete next[item.slot!];
        else next[item.slot!] = itemId;
        return { ...current, equipped: next };
      });
      toast(
        equipped[item.slot] === itemId ? `${item.name} unequipped` : `${item.name} equipped`,
        "info",
      );
    },
    [equipped, toast, update],
  );

  const useItem = useCallback(
    (itemId: string) => {
      let used = false;
      update((current) => {
        const inventoryNow = [...(current.inventory ?? [])];
        const index = inventoryNow.findIndex((entry) => entry.itemId === itemId);
        if (index < 0 || (inventoryNow[index].uses ?? 0) <= 0) return current;
        const left = (inventoryNow[index].uses ?? 0) - 1;
        inventoryNow[index] = { ...inventoryNow[index], uses: left };
        used = true;
        return { ...current, inventory: inventoryNow };
      });
      return used;
    },
    [update],
  );

  const chestEarned = useCallback(
    (chest: ChestDefinition, current: LearnerSnapshot) => {
      const allWeeks = weeks;
      if (chest.metric === "lessons") return current.completedLessons.length;
      if (chest.metric === "modules") {
        return allWeeks
          .flatMap((week) => week.modules)
          .filter(
            (moduleItem) =>
              moduleItem.lessons.length > 0 &&
              moduleItem.lessons.every((lesson) => current.completedLessons.includes(lesson.id)),
          ).length;
      }
      return allWeeks.filter((week) => {
        const lessons = week.modules.flatMap((moduleItem) => moduleItem.lessons);
        return lessons.length > 0 && lessons.every((lesson) => current.completedLessons.includes(lesson.id));
      }).length;
    },
    [weeks],
  );

  const chestProgress = useCallback(
    (chestId: string) => {
      const chest = chests.find((entry) => entry.id === chestId);
      if (!chest) return { earned: 0, target: 1, ready: false, opened: false };
      const earned = Math.min(chest.target, chestEarned(chest, snapshot));
      return {
        earned,
        target: chest.target,
        ready: earned >= chest.target,
        opened: (snapshot.chestsOpened ?? []).includes(chest.id),
      };
    },
    [chestEarned, snapshot],
  );

  const claimChest = useCallback(
    (chestId: string) => {
      const chest = chests.find((entry) => entry.id === chestId);
      if (!chest) return { ok: false, error: "Unknown chest." };
      let outcome: { ok: boolean; error?: string } = { ok: true };
      let event: CoinRewardEvent | null = null;

      update((current) => {
        if ((current.chestsOpened ?? []).includes(chest.id)) {
          outcome = { ok: false, error: "This chest has already been opened." };
          return current;
        }
        if (chestEarned(chest, current) < chest.target) {
          outcome = { ok: false, error: "This chest is not ready yet." };
          return current;
        }
        const balance = (current.coins ?? 0) + chest.coins;
        const transaction = makeTransaction({
          key: `chest:${chest.id}`,
          amount: chest.coins,
          reason: `${chest.name} opened`,
          activity: "achievement",
          refId: chest.id,
          balanceAfter: balance,
        });
        const inventoryNow = [...(current.inventory ?? [])];
        if (!inventoryNow.some((entry) => entry.itemId === chest.itemId)) {
          inventoryNow.push({ itemId: chest.itemId, purchasedAt: new Date().toISOString() });
        }
        event = {
          id: transaction.id,
          amount: transaction.amount,
          reason: transaction.reason,
          activity: transaction.activity,
          balance,
        };
        return {
          ...current,
          coins: balance,
          coinLedger: [...(current.coinLedger ?? []), transaction],
          inventory: inventoryNow,
          chestsOpened: [...(current.chestsOpened ?? []), chest.id],
        };
      });

      if (event !== null) {
        setRewardEvent(event);
        const itemName = itemById(chest.itemId)?.name ?? "a reward";
        toast(`${chest.name} opened — ${chest.coins} coins and ${itemName}`);
      } else if (!outcome.ok) {
        toast(outcome.error ?? "That chest could not be opened", "info");
      }
      return outcome;
    },
    [chestEarned, toast, update],
  );

  const unreadNotifications = notifications.filter(
    (item) => !snapshot.notificationsRead.includes(item.id),
  ).length;

  const markNotificationsRead = useCallback(() => {
    setSnapshot((current) => ({
      ...current,
      notificationsRead: ["n1", "n2", "n3", "n4"],
    }));
  }, []);

  const switchTrack = useCallback(
    (next: TrackId) => {
      update((current) => {
        const fresh = createSnapshot(next, false);
        return {
          ...fresh,
          name: current.name,
          email: current.email,
          cohort: current.cohort,
          xp: current.xp,
          streak: current.streak,
        };
      });
      toast(`Switched to ${trackMeta[next].name} — week 1 is open`, "info");
    },
    [toast],
  );

  const submitFinalProject = useCallback(
    (link: string, walkthrough: string) => {
      const exercise = graduationExercises[trackId];
      const combined = `${walkthrough.trim()}\n\nEvidence: ${link.trim()}`;
      const evaluation = evaluateGraduation(exercise, combined);
      const hasLink = /^https?:\/\/\S+\.\S+/.test(link.trim());
      const approved = evaluation.passed && hasLink;
      const submission: FinalProjectSubmission = {
        link: link.trim(),
        walkthrough: walkthrough.trim(),
        submittedAt: new Date().toISOString(),
        status: approved ? "approved" : "submitted",
        score: evaluation.score,
        review: approved
          ? `Reviewed against the ${exercise.checkpoints.length}-point rubric: every published criterion is met and a working evidence link was supplied.`
          : [...evaluation.reasons, ...(hasLink ? [] : ["Add a working link to the submitted work."])].join(" "),
      };
      update((current) => ({ ...current, finalProject: submission }));
      toast(
        approved
          ? "Final project approved — graduation is unlocked"
          : "Final project saved — some criteria are still outstanding",
        approved ? "success" : "info",
      );
      return {
        approved,
        reasons: approved ? [] : [submission.review ?? ""].filter(Boolean),
      };
    },
    [trackId, toast, update],
  );

  const recordGraduation = useCallback(
    (record: Omit<GraduationRecord, "submittedAt">) => {
      let event: CoinRewardEvent | null = null;
      update((current) => {
        if (current.graduation) return current;
        if (current.finalProject?.status !== "approved") return current;
        const advanced: LearnerSnapshot = {
          ...current,
          graduation: { ...record, submittedAt: new Date().toISOString().slice(0, 10) },
          xp: current.xp + 500,
          xpToday: current.xpToday + 500,
        };
        const rewarded = commitReward(advanced, {
          key: "graduation",
          activity: "graduation",
          reason: "Programme graduation",
        });
        if (rewarded.transaction) {
          event = {
            id: rewarded.transaction.id,
            amount: rewarded.transaction.amount,
            reason: rewarded.transaction.reason,
            activity: rewarded.transaction.activity,
            balance: rewarded.snapshot.coins ?? 0,
          };
        }
        return {
          ...rewarded.snapshot,
          activityLog: withEntry(
            rewarded.snapshot,
            rewardEntry(
              "graduation",
              "DILP graduation",
              500,
              rewarded.transaction?.amount ?? 0,
              "Certificate issued for the completed programme.",
            ),
          ),
        };
      });
      if (event !== null) setRewardEvent(event);
      toast("Graduation recorded · certificate issued");
    },
    [toast, update],
  );

  const resetDemo = useCallback(() => {
    update((current) =>
      normalizeLedger(
        account?.plan === "demo"
          ? createDemoSnapshot({
              name: current.name,
              email: current.email,
              trackId: current.trackId,
            })
          : createSnapshot(current.trackId, false, { name: current.name, email: current.email }),
      ),
    );
    toast(
      account?.plan === "demo"
        ? "Rhema's complete three-month history restored"
        : "Track restarted at week 1",
      "info",
    );
  }, [toast, account?.plan, update]);

  /** Demo-only: opens a month gate so later content can be previewed. */
  const previewGate = useCallback(
    (month: number) => {
      update((current) => ({
        ...current,
        assessments: {
          ...current.assessments,
          [month * 4]: {
            score: 100,
            passed: true,
            attempts: 1,
            submittedAt: new Date().toISOString().slice(0, 10),
            practical: "Month gate opened from the profile preview control.",
          },
        },
      }));
      toast(`Month ${month} gate opened for preview`, "info");
    },
    [toast, update],
  );

  const value: LearnerContextValue = {
    snapshot,
    trackId,
    track,
    weeks,
    level,
    currentWeek,
    currentMonth,
    monthProgress,
    overallProgress,
    completedCount,
    totalLessons,
    nextLesson,
    weekState,
    weekCompletion,
    lessonDone,
    activityDone,
    completeLesson,
    completeActivity,
    saveReflection,
    reflectionFor,
    assessmentResult,
    submitAssessment,
    bossResult,
    bossUnlocked,
    bossReady,
    submitBoss,
    projectProgress,
    startProject,
    reopenProject,
    toggleMilestone,
    submitProject,
    inviteMember,
    acceptMember,
    questProgress,
    achievementProgress,
    activityLog: snapshot.activityLog ?? [],
    coinLedger: snapshot.coinLedger ?? [],
    rewardEvent,
    clearRewardEvent,
    walletOpen,
    setWalletOpen,
    finalProject: snapshot.finalProject,
    submitFinalProject,
    awardCoins,
    inventory,
    equipped,
    ownedItem,
    itemUses,
    purchaseItem,
    equipItem,
    useItem,
    chestProgress,
    claimChest,
    unreadNotifications,
    markNotificationsRead,
    switchTrack,
    graduated: Boolean(snapshot.graduation),
    graduation: snapshot.graduation,
    recordGraduation,
    resetDemo,
    previewGate,
    toast,
  };

  return (
    <LearnerContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        <AnimatePresence>
          {toasts.map((item) => (
            <motion.div
              key={item.id}
              className={`toast toast--${item.tone}`}
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2 }}
            >
              {item.tone === "success" ? <CheckCircle2 size={18} /> : <Info size={18} />}
              <span>{item.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </LearnerContext.Provider>
  );
}

export function useLearner(): LearnerContextValue {
  const context = useContext(LearnerContext);
  if (!context) throw new Error("useLearner must be used inside LearnerProvider");
  return context;
}
