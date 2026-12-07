"""Payloads for the Learning Centre, Practice Centre, projects and staff areas."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class SectionRead(BaseModel):
    id: int
    position: int
    kind: str
    title: str | None = None
    body: dict = {}


class ActivitySummary(BaseModel):
    id: int
    kind: str
    title: str
    description: str | None = None
    xp_value: int
    question_count: int
    passed: bool
    best_score: float | None = None


class LessonDetail(BaseModel):
    id: int
    title: str
    description: str | None = None
    objectives: list[str] = []
    xp_value: int
    estimated_minutes: int
    state: str
    month_title: str
    month_position: int
    week_title: str
    module_title: str
    position: int
    sections: list[SectionRead]
    activities: list[ActivitySummary]
    completed: bool
    completed_at: str | None = None
    completed_sections: list[int] = []
    prev_lesson_id: int | None = None
    next_lesson_id: int | None = None
    next_lesson_title: str | None = None


class SectionProgressRequest(BaseModel):
    section_id: int


class LessonCompletionResult(BaseModel):
    lesson_id: int
    already_completed: bool
    xp_awarded: int
    total_xp: int
    level: int
    level_up: bool
    streak: int
    achievements: list[str] = []
    next_lesson_id: int | None = None
    next_lesson_title: str | None = None


class OptionRead(BaseModel):
    id: int
    label: str


class QuestionRead(BaseModel):
    id: int
    position: int
    kind: str
    prompt: str
    points: int
    options: list[OptionRead] = []
    payload: dict = {}
    tests: list[dict] = []


class PracticeSummary(BaseModel):
    id: int
    kind: str
    title: str
    description: str | None = None
    lesson_title: str
    lesson_id: int | None = None
    xp_value: int
    pass_score: int
    question_count: int
    attempts_used: int
    passed: bool
    best_score: float | None = None
    locked: bool = False


class PracticeDetail(PracticeSummary):
    instructions: str | None = None
    max_attempts: int | None = None
    questions: list[QuestionRead] = []


class AnswerIn(BaseModel):
    question_id: int
    value: Any = None


class SubmitRequest(BaseModel):
    answers: list[AnswerIn] = Field(default_factory=list)


class QuestionResult(BaseModel):
    question_id: int
    correct: bool
    points_awarded: float
    explanation: str | None = None
    expected: Any = None
    actual: Any = None


class SubmitResult(BaseModel):
    activity_id: int
    score: float
    passed: bool
    xp_awarded: int
    correct_count: int
    question_count: int
    attempt_no: int
    total_xp: int
    level: int
    level_up: bool
    achievements: list[str] = []
    results: list[QuestionResult] = []


class RunRequest(BaseModel):
    code: str = Field(min_length=1, max_length=20_000)


class RunTestResult(BaseModel):
    test_id: int
    passed: bool
    hidden: bool
    expected: str | None = None
    actual: str | None = None
    error: str | None = None


class RunResult(BaseModel):
    ok: bool
    stdout: str
    stderr: str
    duration_ms: int
    error: str | None = None
    tests: list[RunTestResult] = []


class QuestClaimResult(BaseModel):
    quest_code: str
    claimed: bool
    xp_awarded: int
    total_xp: int


# --- projects -------------------------------------------------------------
class ProjectRead(BaseModel):
    id: int
    month_title: str
    month_position: int
    title: str
    summary: str | None = None
    brief: str | None = None
    requirements: list[str] = []
    objectives: list[str] = []
    rubric: list[dict] = []
    deadline: str | None = None
    presentation_on: str | None = None
    xp_reward: int
    submission_status: str | None = None
    submission_id: int | None = None
    submitted_at: str | None = None
    score: float | None = None
    feedback: str | None = None


class SubmissionRequest(BaseModel):
    github_url: str | None = Field(default=None, max_length=500)
    live_url: str | None = Field(default=None, max_length=500)
    description: str | None = Field(default=None, max_length=4000)


class SubmissionRead(BaseModel):
    id: int
    project_id: int
    project_title: str
    learner_name: str
    learner_email: str
    attempt_no: int
    github_url: str | None = None
    live_url: str | None = None
    description: str | None = None
    status: str
    submitted_at: str
    score: float | None = None
    decision: str | None = None
    feedback: str | None = None
    reviewed_at: str | None = None


# --- staff ---------------------------------------------------------------
class LearnerRow(BaseModel):
    id: int
    full_name: str
    email: str
    track_name: str | None = None
    total_xp: int
    level: int
    lessons_completed: int
    streak: int
    last_learning_date: str | None = None
    is_active: bool


class ReviewRequest(BaseModel):
    decision: str = Field(pattern="^(pass|resubmit|reject)$")
    total_score: float = Field(ge=0, le=100)
    feedback: str = Field(min_length=3, max_length=4000)
    rubric_scores: dict[str, float] = Field(default_factory=dict)


class ReviewResult(BaseModel):
    submission_id: int
    status: str
    xp_awarded: int
    learner_notified: bool


class AdminOverview(BaseModel):
    totals: dict[str, int]
    xp_earned_platform: int
    track_distribution: list[dict]
    recent_learners: list[LearnerRow]
    pending_reviews: int
    settings: list[dict]


class AdminUserRow(BaseModel):
    id: int
    full_name: str
    email: str
    roles: list[str]
    track_name: str | None = None
    total_xp: int
    is_active: bool
    created_at: str


class UserUpdateRequest(BaseModel):
    is_active: bool | None = None
    roles: list[str] | None = None


# --- progress -------------------------------------------------------------
class ProgressWeek(BaseModel):
    label: str
    xp: int
    lessons: int


class RequirementProgress(BaseModel):
    kind: str
    description: str | None = None
    threshold: float
    current: float
    percent: float
    met: bool


class ProgressRead(BaseModel):
    level: dict
    streak: dict
    lessons_completed: int
    lessons_total: int
    exercises_passed: int
    exercises_total: int
    assessments: list[dict]
    projects: list[dict]
    weeks: list[ProgressWeek]
    months: list[dict]
    achievements: list[dict]
    leaderboard_rank: int | None = None
    cohort_size: int = 0
    certificate: dict
