import type { TrackTone } from "../types/landing";
import type { TrackId } from "../types/landing";
import type { LeaderboardEntry } from "../types/learner";
import { trackMeta } from "./tracks";

/**
 * Track-specific leaderboards.
 *
 * Each track has its own cohort dataset. Learners never appear on another
 * track's board, and the signed-in learner is inserted with their real XP and
 * name rather than a hard-coded placeholder.
 */

export type LeaderboardPeriod = "weekly" | "monthly" | "alltime";

export interface BoardMember {
  id: string;
  name: string;
  gender: "female" | "male";
  achievements: number;
  weekly: number;
  monthly: number;
  alltime: number;
}

export const trackBoards: Record<TrackId, BoardMember[]> = {
  frontend: [
    { id: "fe-amara", name: "Amara Bakare", gender: "female", achievements: 8, weekly: 340, monthly: 1620, alltime: 5410 },
    { id: "fe-tobi", name: "Tobi Adeyemi", gender: "male", achievements: 7, weekly: 310, monthly: 1480, alltime: 4980 },
    { id: "fe-zainab", name: "Zainab Bello", gender: "female", achievements: 6, weekly: 275, monthly: 1310, alltime: 4620 },
    { id: "fe-david", name: "David Okonkwo", gender: "male", achievements: 6, weekly: 250, monthly: 1240, alltime: 4310 },
    { id: "fe-chioma", name: "Chioma Eze", gender: "female", achievements: 5, weekly: 220, monthly: 1105, alltime: 3940 },
    { id: "fe-miles", name: "Miles Danjuma", gender: "male", achievements: 4, weekly: 185, monthly: 960, alltime: 3470 },
    { id: "fe-hauwa", name: "Hauwa Idris", gender: "female", achievements: 4, weekly: 160, monthly: 870, alltime: 3120 },
    { id: "fe-emeka", name: "Emeka Nwosu", gender: "male", achievements: 3, weekly: 140, monthly: 720, alltime: 2650 },
  ],
  backend: [
    { id: "be-ifeanyi", name: "Ifeanyi Obi", gender: "male", achievements: 9, weekly: 380, monthly: 1780, alltime: 5840 },
    { id: "be-fatima", name: "Fatima Sani", gender: "female", achievements: 8, weekly: 345, monthly: 1610, alltime: 5290 },
    { id: "be-kunle", name: "Kunle Ajayi", gender: "male", achievements: 7, weekly: 300, monthly: 1400, alltime: 4710 },
    { id: "be-grace", name: "Grace Etim", gender: "female", achievements: 6, weekly: 265, monthly: 1275, alltime: 4280 },
    { id: "be-sodiq", name: "Sodiq Lawal", gender: "male", achievements: 5, weekly: 230, monthly: 1120, alltime: 3860 },
    { id: "be-nneka", name: "Nneka Uche", gender: "female", achievements: 5, weekly: 205, monthly: 1010, alltime: 3510 },
    { id: "be-bala", name: "Bala Musa", gender: "male", achievements: 4, weekly: 170, monthly: 890, alltime: 3040 },
    { id: "be-temi", name: "Temi Alade", gender: "female", achievements: 3, weekly: 145, monthly: 765, alltime: 2590 },
  ],
  data: [
    { id: "da-chiamaka", name: "Chiamaka Obi", gender: "female", achievements: 9, weekly: 360, monthly: 1720, alltime: 5610 },
    { id: "da-yusuf", name: "Yusuf Bello", gender: "male", achievements: 8, weekly: 330, monthly: 1555, alltime: 5120 },
    { id: "da-ada", name: "Ada Nnamdi", gender: "female", achievements: 7, weekly: 290, monthly: 1370, alltime: 4680 },
    { id: "da-samuel", name: "Samuel Ojo", gender: "male", achievements: 6, weekly: 258, monthly: 1230, alltime: 4210 },
    { id: "da-halima", name: "Halima Yusuf", gender: "female", achievements: 6, weekly: 228, monthly: 1090, alltime: 3770 },
    { id: "da-peter", name: "Peter Eze", gender: "male", achievements: 5, weekly: 195, monthly: 940, alltime: 3320 },
    { id: "da-blessing", name: "Blessing Ade", gender: "female", achievements: 4, weekly: 165, monthly: 830, alltime: 2870 },
    { id: "da-farouk", name: "Farouk Sani", gender: "male", achievements: 3, weekly: 135, monthly: 700, alltime: 2410 },
  ],
  product: [
    { id: "pd-zara", name: "Zara Ahmed", gender: "female", achievements: 8, weekly: 325, monthly: 1570, alltime: 5180 },
    { id: "pd-daniel", name: "Daniel Ekpo", gender: "male", achievements: 8, weekly: 300, monthly: 1455, alltime: 4870 },
    { id: "pd-kelechi", name: "Kelechi Nwankwo", gender: "male", achievements: 7, weekly: 270, monthly: 1320, alltime: 4420 },
    { id: "pd-simi", name: "Simi Ogun", gender: "female", achievements: 6, weekly: 240, monthly: 1180, alltime: 3990 },
    { id: "pd-bashir", name: "Bashir Ali", gender: "male", achievements: 5, weekly: 210, monthly: 1050, alltime: 3560 },
    { id: "pd-ngozi", name: "Ngozi Ibe", gender: "female", achievements: 5, weekly: 182, monthly: 905, alltime: 3140 },
    { id: "pd-tunde", name: "Tunde Balogun", gender: "male", achievements: 4, weekly: 155, monthly: 790, alltime: 2710 },
    { id: "pd-peace", name: "Peace Etim", gender: "female", achievements: 3, weekly: 128, monthly: 665, alltime: 2280 },
  ],
  cyber: [
    { id: "cy-ibrahim", name: "Ibrahim Sule", gender: "male", achievements: 9, weekly: 355, monthly: 1690, alltime: 5470 },
    { id: "cy-esther", name: "Esther Danladi", gender: "female", achievements: 8, weekly: 322, monthly: 1520, alltime: 5040 },
    { id: "cy-chinedu", name: "Chinedu Eze", gender: "male", achievements: 7, weekly: 285, monthly: 1350, alltime: 4530 },
    { id: "cy-aisha", name: "Aisha Garba", gender: "female", achievements: 6, weekly: 252, monthly: 1210, alltime: 4100 },
    { id: "cy-femi", name: "Femi Ola", gender: "male", achievements: 6, weekly: 222, monthly: 1075, alltime: 3680 },
    { id: "cy-rita", name: "Rita Udo", gender: "female", achievements: 5, weekly: 190, monthly: 925, alltime: 3230 },
    { id: "cy-musa", name: "Musa Danjuma", gender: "male", achievements: 4, weekly: 162, monthly: 815, alltime: 2790 },
    { id: "cy-vivian", name: "Vivian Obi", gender: "female", achievements: 3, weekly: 132, monthly: 690, alltime: 2340 },
  ],
};

const toneForTrack: Record<TrackId, TrackTone> = {
  frontend: "peach",
  backend: "mint",
  data: "blue",
  product: "yellow",
  cyber: "sky",
};

export interface LearnerBoardIdentity {
  name: string;
  xp: number;
  gender: "female" | "male";
  achievements: number;
  isDemo?: boolean;
}

/** Only the learner's own track, with the learner's real XP in the ranking. */
export function leaderboardForTrack(
  trackId: TrackId,
  period: LeaderboardPeriod,
  learner: LearnerBoardIdentity,
): LeaderboardEntry[] {
  const tone = toneForTrack[trackId];
  const trackName = trackMeta[trackId].shortName;

  const rows: LeaderboardEntry[] = trackBoards[trackId].map((member) => ({
    id: member.id,
    name: member.name,
    xp: member[period],
    track: trackName,
    rank: 0,
    tone,
    level: Math.max(1, Math.floor(member.alltime / 400) + 1),
    achievements: member.achievements,
    gender: member.gender,
  }));

  const learnerXp =
    period === "alltime" ? learner.xp : period === "monthly" ? Math.round(learner.xp * 0.32) : Math.round(learner.xp * 0.085);

  rows.push({
    id: "you",
    name: learner.isDemo ? `${learner.name} (demo)` : learner.name,
    xp: learnerXp,
    track: trackName,
    rank: 0,
    isYou: true,
    tone,
    level: Math.max(1, Math.floor(learner.xp / 400) + 1),
    achievements: learner.achievements,
    gender: learner.gender,
  });

  return rows
    .sort((a, b) => b.xp - a.xp)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}
