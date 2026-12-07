import type {
  Achievement,
  AppNotification,
  Deadline,
  LeaderboardEntry,
  Quest,
} from "../types/learner";
import type { TrackId } from "../types/landing";
import { trackMeta } from "./tracks";

export const achievements: Achievement[] = [
  {
    id: "first-step",
    name: "First Step",
    description: "Complete your first lesson.",
    icon: "sparkles",
    xp: 25,
    rule: { kind: "lessons", value: 1 },
  },
  {
    id: "week-one",
    name: "Week One Down",
    description: "Finish every lesson in a week.",
    icon: "book",
    xp: 50,
    rule: { kind: "lessons", value: 6 },
  },
  {
    id: "deep-diver",
    name: "Deep Diver",
    description: "Complete 30 lessons.",
    icon: "rocket",
    xp: 150,
    rule: { kind: "lessons", value: 30 },
  },
  {
    id: "practitioner",
    name: "Practitioner",
    description: "Submit five practice activities.",
    icon: "target",
    xp: 75,
    rule: { kind: "activities", value: 5 },
  },
  {
    id: "assessment-ready",
    name: "Assessment Ready",
    description: "Pass your first weekly assessment.",
    icon: "shield",
    xp: 100,
    rule: { kind: "assessments", value: 1 },
  },
  {
    id: "boss-slayer",
    name: "Boss Slayer",
    description: "Clear a monthly Boss Level.",
    icon: "trophy",
    xp: 300,
    rule: { kind: "bosses", value: 1 },
  },
  {
    id: "team-player",
    name: "Team Player",
    description: "Submit a project with your squad.",
    icon: "star",
    xp: 100,
    rule: { kind: "projects", value: 1 },
  },
  {
    id: "streak-keeper",
    name: "Streak Keeper",
    description: "Reach a seven-day learning streak.",
    icon: "flame",
    xp: 80,
    rule: { kind: "streak", value: 7 },
  },
  {
    id: "xp-hunter",
    name: "XP Hunter",
    description: "Bank 2,000 XP.",
    icon: "star",
    xp: 200,
    rule: { kind: "xp", value: 2000 },
  },
  {
    id: "month-one",
    name: "Month One Master",
    description: "Pass every assessment in Month 1.",
    icon: "shield",
    xp: 250,
    rule: { kind: "assessments", value: 4 },
  },
];

export const quests: Quest[] = [
  { id: "daily-xp", label: "Earn 50 XP", scope: "daily", target: 50, unit: "xp", reward: 20 },
  { id: "daily-lesson", label: "Complete 1 lesson", scope: "daily", target: 1, unit: "lesson", reward: 20 },
  {
    id: "weekly-practice",
    label: "Submit 3 practice activities",
    scope: "weekly",
    target: 3,
    unit: "activity",
    reward: 60,
  },
  {
    id: "weekly-assessment",
    label: "Pass this week's assessment",
    scope: "weekly",
    target: 1,
    unit: "assessment",
    reward: 100,
  },
];

export const leaderboardSeed: LeaderboardEntry[] = [
  { id: "chioma", name: "Chioma Eze", xp: 1980, track: "Data Analysis", rank: 0, tone: "blue" },
  { id: "tobi", name: "Tobi Adeyemi", xp: 1620, track: "Backend", rank: 0, tone: "mint" },
  { id: "you", name: "You", xp: 1450, track: "Frontend", rank: 0, isYou: true, tone: "peach" },
  { id: "zainab", name: "Zainab Bello", xp: 1330, track: "Product Design", rank: 0, tone: "yellow" },
  { id: "david", name: "David Okonkwo", xp: 1210, track: "Cybersecurity", rank: 0, tone: "sky" },
  { id: "amara-b", name: "Amara Bakare", xp: 1140, track: "Frontend", rank: 0, tone: "peach" },
  { id: "hauwa", name: "Hauwa Idris", xp: 990, track: "Data Analysis", rank: 0, tone: "blue" },
  { id: "miles", name: "Miles Danjuma", xp: 860, track: "Backend", rank: 0, tone: "mint" },
];

export function leaderboardFor(xp: number): LeaderboardEntry[] {
  return leaderboardSeed
    .map((entry) => (entry.isYou ? { ...entry, xp } : entry))
    .sort((a, b) => b.xp - a.xp)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export const notifications: AppNotification[] = [
  {
    id: "n1",
    kind: "assessment",
    title: "Week 2 assessment opens Friday",
    body: "You are three lessons away. Complete the remaining modules to unlock it.",
    time: "2h ago",
  },
  {
    id: "n2",
    kind: "project",
    title: "Squad build: first integration on Friday",
    body: "Tobi pushed the shared component contract. Pull before your next commit.",
    time: "Yesterday",
  },
  {
    id: "n3",
    kind: "achievement",
    title: "Achievement unlocked: Week One Down",
    body: "You finished every lesson in week one. +50 XP added to your total.",
    time: "2 days ago",
  },
  {
    id: "n4",
    kind: "announcement",
    title: "Cohort 2 town hall",
    body: "Thursday 16:00. Bring one question about your capstone proposal.",
    time: "3 days ago",
  },
];

/** ISO date N days from today, used so deadline states stay accurate. */
export function daysFromNow(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function deadlinesFor(trackId: TrackId): Deadline[] {
  const track = trackMeta[trackId];

  return [
    {
      id: "assessment-2",
      title: "Week 2 assessment",
      detail: `Covers ${track.shortName} week 2`,
      when: "Friday, 23:59",
      tone: "peach",
      to: "/assessments/2",
      course: `${track.name} · Month 1`,
      module: "Week 2 — applied assessment",
      description:
        "Three knowledge questions and one practical task. You need 80% plus a practical submission of at least 30 characters to pass; the week 3 material stays locked until you do.",
      due: daysFromNow(3),
      requirements: [
        "Answer all three knowledge questions (80% pass mark)",
        "Submit the practical task with a link or pasted work",
        "Write one sentence explaining the trade-off you accepted",
      ],
      materials: [
        { label: "Revise week 2 lessons", to: "/learn/week/2" },
        { label: "Practise the week 2 exercise", to: "/practice" },
      ],
      action: "Open assessment",
    },
    {
      id: "squad",
      title: "Squad build · milestone 3",
      detail: "First integration due",
      when: "Tomorrow",
      tone: "blue",
      to: `/projects/${trackId}-squad`,
      course: `${track.name} · Project studio`,
      module: "Squad build — integration milestone",
      description:
        "Integrate the shared component contract into the squad build, then mark the milestone complete so your partners can see it. The final submission follows this milestone.",
      due: daysFromNow(1),
      requirements: [
        "Pull the shared component contract before your next commit",
        "Integrate one component and describe the change",
        "Mark milestone 3 complete in the project workspace",
      ],
      materials: [
        { label: "Open the squad workspace", to: `/projects/${trackId}-squad` },
        { label: "Read the project brief", to: "/projects" },
      ],
      action: "Continue task",
    },
    {
      id: "boss-1",
      title: `Boss Level: ${track.months[0].name}`,
      detail: "Month 1 challenge brief",
      when: "in 5 days",
      tone: "mint",
      to: "/boss/1",
      course: `${track.name} · Month 1`,
      module: "Boss Level 1 — applied challenge",
      description:
        "The month's capstone. It opens once the week 4 assessment is passed, and it must be cleared before Month 2 unlocks. Submit a working link and a short written walkthrough.",
      due: daysFromNow(5),
      requirements: [
        "Pass the week 4 assessment first",
        "Submit a working link to the build",
        "Write a walkthrough of the decisions you took",
      ],
      materials: [
        { label: "Read the Boss brief", to: "/boss/1" },
        { label: "Review Month 1 lessons", to: "/learn" },
      ],
      action: "View instructions",
    },
  ];
}
