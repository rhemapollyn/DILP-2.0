"""Payloads for the learner dashboard, track selection and leaderboards."""

from __future__ import annotations

from pydantic import BaseModel, Field


class TrackSelectionRequest(BaseModel):
    track_slug: str = Field(min_length=2, max_length=64)


class LessonNode(BaseModel):
    id: int
    title: str
    description: str | None = None
    xp_value: int
    estimated_minutes: int
    state: str  # complete | current | locked
    completed_at: str | None = None


class WeekNode(BaseModel):
    id: int
    position: int
    title: str
    lessons: list[LessonNode]


class MonthNode(BaseModel):
    id: int
    position: int
    title: str
    subtitle: str | None = None
    state: str
    progress_percent: float
    lessons_completed: int
    lessons_total: int
    weeks: list[WeekNode]


class LevelInfo(BaseModel):
    total_xp: int
    level: int
    xp_into_level: int
    xp_for_level: int
    percent: float


class StreakInfo(BaseModel):
    current: int
    longest: int
    learned_today: bool
    last_learning_date: str | None = None


class TaskCard(BaseModel):
    id: int | None = None
    code: str
    title: str
    description: str | None = None
    progress: int
    target: int
    xp_reward: int
    complete: bool
    claimed: bool


class AchievementCard(BaseModel):
    code: str
    name: str
    description: str
    icon: str | None = None
    xp_reward: int
    unlocked: bool
    unlocked_at: str | None = None


class ContinueCard(BaseModel):
    lesson_id: int
    lesson_title: str
    month_title: str
    week_title: str
    estimated_minutes: int
    xp_value: int


class TrackSummary(BaseModel):
    id: int
    slug: str
    name: str
    tagline: str | None = None
    accent_color: str | None = None


class LearnerStats(BaseModel):
    lessons_completed: int
    lessons_total: int
    badges: int
    minutes_learned: int
    days_active: int


class DashboardRead(BaseModel):
    track: TrackSummary | None = None
    level: LevelInfo
    streak: StreakInfo
    stats: LearnerStats
    continue_lesson: ContinueCard | None = None
    months: list[MonthNode]
    quests: list[TaskCard]
    achievements: list[AchievementCard]


class LeaderboardRow(BaseModel):
    rank: int
    user_id: int
    full_name: str
    avatar_url: str | None = None
    total_xp: int
    level: int
    is_current_user: bool
