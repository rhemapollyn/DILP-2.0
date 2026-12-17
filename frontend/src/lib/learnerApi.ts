/**
 * One function per backend endpoint, typed to match the FastAPI schemas.
 *
 * Screens call these instead of reaching into `fetch` directly, so the token
 * handling, error messages and payload shapes live in one place.
 */

import { apiGet, apiPost, apiPut } from "./apiClient";
import type { ApiUser } from "./authApi";

/* --------------------------------------------------------------- types */

export interface TrackRead {
  id: number;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  icon: string | null;
  accent_color: string | null;
  is_primary: boolean;
  is_sample: boolean;
}

export interface LessonNode {
  id: number;
  title: string;
  description: string | null;
  xp_value: number;
  estimated_minutes: number;
  state: "complete" | "current" | "locked";
  completed_at: string | null;
}

export interface WeekNode {
  id: number;
  position: number;
  title: string;
  lessons: LessonNode[];
}

export interface MonthNode {
  id: number;
  position: number;
  title: string;
  subtitle: string | null;
  state: "complete" | "current" | "locked";
  progress_percent: number;
  lessons_completed: number;
  lessons_total: number;
  weeks: WeekNode[];
}

export interface LevelInfo {
  total_xp: number;
  level: number;
  xp_into_level: number;
  xp_for_level: number;
  percent: number;
}

export interface StreakInfo {
  current: number;
  longest: number;
  learned_today: boolean;
  last_learning_date: string | null;
}

export interface TaskCard {
  id: number | null;
  code: string;
  title: string;
  description: string | null;
  progress: number;
  target: number;
  xp_reward: number;
  complete: boolean;
  claimed: boolean;
}

export interface AchievementCard {
  code: string;
  name: string;
  description: string;
  icon: string | null;
  xp_reward: number;
  unlocked: boolean;
  unlocked_at: string | null;
}

export interface ContinueCard {
  lesson_id: number;
  lesson_title: string;
  month_title: string;
  week_title: string;
  estimated_minutes: number;
  xp_value: number;
}

export interface TrackSummary {
  id: number;
  slug: string;
  name: string;
  tagline: string | null;
  accent_color: string | null;
}

export interface LearnerStats {
  lessons_completed: number;
  lessons_total: number;
  badges: number;
  minutes_learned: number;
  days_active: number;
}

export interface DashboardRead {
  track: TrackSummary | null;
  level: LevelInfo;
  streak: StreakInfo;
  stats: LearnerStats;
  continue_lesson: ContinueCard | null;
  months: MonthNode[];
  quests: TaskCard[];
  achievements: AchievementCard[];
}

export interface LeaderboardRow {
  rank: number;
  user_id: number;
  full_name: string;
  avatar_url: string | null;
  total_xp: number;
  level: number;
  is_current_user: boolean;
}

export interface SectionRead {
  id: number;
  position: number;
  kind: string;
  title: string | null;
  body: Record<string, unknown>;
}

export interface ActivitySummary {
  id: number;
  kind: string;
  title: string;
  description: string | null;
  xp_value: number;
  question_count: number;
  passed: boolean;
  best_score: number | null;
}

export interface LessonDetail {
  id: number;
  title: string;
  description: string | null;
  objectives: string[];
  xp_value: number;
  estimated_minutes: number;
  state: string;
  month_title: string;
  month_position: number;
  week_title: string;
  module_title: string;
  position: number;
  sections: SectionRead[];
  activities: ActivitySummary[];
  completed: boolean;
  completed_at: string | null;
  completed_sections: number[];
  prev_lesson_id: number | null;
  next_lesson_id: number | null;
  next_lesson_title: string | null;
}

export interface LessonCompletionResult {
  lesson_id: number;
  already_completed: boolean;
  xp_awarded: number;
  total_xp: number;
  level: number;
  level_up: boolean;
  streak: number;
  achievements: string[];
  next_lesson_id: number | null;
  next_lesson_title: string | null;
}

export interface PracticeSummary {
  id: number;
  kind: string;
  title: string;
  description: string | null;
  lesson_title: string;
  lesson_id: number | null;
  xp_value: number;
  pass_score: number;
  question_count: number;
  attempts_used: number;
  passed: boolean;
  best_score: number | null;
  locked: boolean;
}

export interface QuestionRead {
  id: number;
  position: number;
  kind: string;
  prompt: string;
  points: number;
  options: { id: number; label: string }[];
  payload: Record<string, unknown>;
  tests: Record<string, unknown>[];
}

export interface PracticeDetail extends PracticeSummary {
  instructions: string | null;
  max_attempts: number | null;
  questions: QuestionRead[];
}

export interface RunTestResult {
  test_id: number;
  passed: boolean;
  hidden: boolean;
  expected: string | null;
  actual: string | null;
  error: string | null;
}

export interface RunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  duration_ms: number;
  error: string | null;
  tests: RunTestResult[];
}

export interface QuestionResult {
  question_id: number;
  correct: boolean;
  points_awarded: number;
  explanation: string | null;
  expected: unknown;
  actual: unknown;
}

export interface SubmitResult {
  activity_id: number;
  score: number;
  passed: boolean;
  xp_awarded: number;
  correct_count: number;
  question_count: number;
  attempt_no: number;
  total_xp: number;
  level: number;
  level_up: boolean;
  achievements: string[];
  results: QuestionResult[];
}

export interface QuestClaimResult {
  quest_code: string;
  claimed: boolean;
  xp_awarded: number;
  total_xp: number;
}

export interface ProgressWeek {
  label: string;
  xp: number;
  lessons: number;
}

export interface RequirementProgress {
  kind: string;
  description: string | null;
  threshold: number;
  current: number;
  percent: number;
  met: boolean;
}

export interface ProgressRead {
  level: LevelInfo;
  streak: StreakInfo;
  lessons_completed: number;
  lessons_total: number;
  exercises_passed: number;
  exercises_total: number;
  assessments: Record<string, unknown>[];
  projects: Record<string, unknown>[];
  weeks: ProgressWeek[];
  months: Record<string, unknown>[];
  achievements: Record<string, unknown>[];
  leaderboard_rank: number | null;
  cohort_size: number;
  certificate: {
    eligible?: boolean;
    issued?: boolean;
    requirements?: RequirementProgress[];
    [key: string]: unknown;
  };
}

export interface ProjectRead {
  id: number;
  month_title: string;
  month_position: number;
  title: string;
  summary: string | null;
  brief: string | null;
  requirements: string[];
  objectives: string[];
  rubric: Record<string, unknown>[];
  deadline: string | null;
  presentation_on: string | null;
  xp_reward: number;
  submission_status: string | null;
  submission_id: number | null;
  submitted_at: string | null;
  score: number | null;
  feedback: string | null;
}

export interface SubmissionRead {
  id: number;
  project_id: number;
  project_title: string;
  learner_name: string;
  learner_email: string;
  attempt_no: number;
  github_url: string | null;
  live_url: string | null;
  description: string | null;
  status: string;
  submitted_at: string;
  score: number | null;
  decision: string | null;
  feedback: string | null;
  reviewed_at: string | null;
}

export interface AppNotification {
  id: number;
  title: string;
  body: string;
  kind: string;
  link: string | null;
  created_at: string;
  read: boolean;
}

export interface SubmissionInput {
  github_url?: string;
  live_url?: string;
  description?: string;
}

/* ----------------------------------------------------------- endpoints */

export function getTracks(): Promise<TrackRead[]> {
  return apiGet<TrackRead[]>("/api/v1/tracks");
}

export function getDashboard(): Promise<DashboardRead> {
  return apiGet<DashboardRead>("/api/v1/dashboard");
}

export function getLeaderboard(limit = 10): Promise<LeaderboardRow[]> {
  return apiGet<LeaderboardRow[]>(`/api/v1/leaderboard?limit=${limit}`);
}

export function getQuests(): Promise<TaskCard[]> {
  return apiGet<TaskCard[]>("/api/v1/quests");
}

export function getAchievements(): Promise<AchievementCard[]> {
  return apiGet<AchievementCard[]>("/api/v1/achievements");
}

export function getLesson(lessonId: number): Promise<LessonDetail> {
  return apiGet<LessonDetail>(`/api/v1/lessons/${lessonId}`);
}

export function saveSection(lessonId: number, sectionId: number): Promise<number[]> {
  return apiPut<number[]>(`/api/v1/lessons/${lessonId}/sections/${sectionId}`);
}

export function completeLesson(lessonId: number): Promise<LessonCompletionResult> {
  return apiPost<LessonCompletionResult>(`/api/v1/lessons/${lessonId}/complete`);
}

export function getPractice(): Promise<PracticeSummary[]> {
  return apiGet<PracticeSummary[]>("/api/v1/practice");
}

export function getPracticeActivity(activityId: number): Promise<PracticeDetail> {
  return apiGet<PracticeDetail>(`/api/v1/practice/${activityId}`);
}

export function runActivity(activityId: number, code: string): Promise<RunResult> {
  return apiPost<RunResult>(`/api/v1/practice/${activityId}/run`, { code });
}

export function submitActivity(
  activityId: number,
  answers: { question_id: number; value: unknown }[],
): Promise<SubmitResult> {
  return apiPost<SubmitResult>(`/api/v1/practice/${activityId}/submit`, { answers });
}

export function claimQuest(code: string): Promise<QuestClaimResult> {
  return apiPost<QuestClaimResult>(`/api/v1/quests/${code}/claim`);
}

export function getProgress(): Promise<ProgressRead> {
  return apiGet<ProgressRead>("/api/v1/progress");
}

export function getNotifications(limit = 20): Promise<AppNotification[]> {
  return apiGet<AppNotification[]>(`/api/v1/notifications?limit=${limit}`);
}

export function getProjects(): Promise<ProjectRead[]> {
  return apiGet<ProjectRead[]>("/api/v1/projects");
}

export function submitProject(projectId: number, input: SubmissionInput): Promise<SubmissionRead> {
  return apiPost<SubmissionRead>(`/api/v1/projects/${projectId}/submissions`, input);
}

export function getMe(): Promise<ApiUser> {
  return apiGet<ApiUser>("/api/v1/users/me");
}

export function chooseTrack(trackSlug: string): Promise<ApiUser> {
  return apiPut<ApiUser>("/api/v1/users/me/track", { track_slug: trackSlug });
}

export interface HealthRead {
  status: string;
  app: string;
  version: string;
  environment: string;
  database: string;
}

export function getHealth(): Promise<HealthRead> {
  return apiGet<HealthRead>("/api/v1/health");
}
