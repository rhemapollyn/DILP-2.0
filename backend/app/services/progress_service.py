"""The Progress centre: one read that powers charts, badges and certificates."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.assessment import Project, Review, Submission
from app.models.certificate import Certificate, CertificateRequirement
from app.models.curriculum import (
    ACTIVITY_BOSS_LEVEL,
    ACTIVITY_WEEKLY_ASSESSMENT,
    Activity,
    Lesson,
    Module,
    Month,
    Week,
)
from app.models.gamification import LearningDay, Streak, UserAchievement, UserLevel, XpTransaction
from app.models.progress import ActivityAttempt, LessonCompletion
from app.models.user import User
from app.schemas.learning import ProgressRead, ProgressWeek, RequirementProgress
from app.services import dashboard_service


def _activity_track(db: Session, activity: Activity) -> int | None:
    if activity.lesson_id:
        lesson = db.get(Lesson, activity.lesson_id)
        module = db.get(Module, lesson.module_id) if lesson else None
        week = db.get(Week, module.week_id) if module else None
        month = db.get(Month, week.month_id) if week else None
        return month.track_id if month else None
    if activity.week_id:
        week = db.get(Week, activity.week_id)
        month = db.get(Month, week.month_id) if week else None
        return month.track_id if month else None
    if activity.month_id:
        month = db.get(Month, activity.month_id)
        return month.track_id if month else None
    return None


def _weeks(db: Session, user: User) -> list[ProgressWeek]:
    today = datetime.now(UTC).date()
    monday = today - timedelta(days=today.weekday())
    series: list[ProgressWeek] = []

    for offset in range(7, -1, -1):
        start = monday - timedelta(weeks=offset)
        end = start + timedelta(days=7)
        xp = int(
            db.scalar(
                select(func.coalesce(func.sum(XpTransaction.amount), 0)).where(
                    XpTransaction.user_id == user.id,
                    XpTransaction.created_at >= datetime.combine(start, datetime.min.time(), tzinfo=UTC),
                    XpTransaction.created_at < datetime.combine(end, datetime.min.time(), tzinfo=UTC),
                )
            )
            or 0
        )
        lessons = int(
            db.scalar(
                select(func.count())
                .select_from(LessonCompletion)
                .where(
                    LessonCompletion.user_id == user.id,
                    LessonCompletion.completed_at >= datetime.combine(start, datetime.min.time(), tzinfo=UTC),
                    LessonCompletion.completed_at < datetime.combine(end, datetime.min.time(), tzinfo=UTC),
                )
            )
            or 0
        )
        series.append(ProgressWeek(label=start.strftime("%d %b"), xp=xp, lessons=lessons))
    return series


def build_progress(db: Session, user: User) -> ProgressRead:
    level_row = db.get(UserLevel, user.id)
    total_xp = level_row.total_xp if level_row else 0
    streak = db.get(Streak, user.id)

    lessons_total = 0
    lessons_done = 0
    months_payload: list[dict] = []
    assessments: list[dict] = []
    certificate: dict = {"requirements": [], "percent": 0.0, "issued": None}

    if user.selected_track_id:
        months = db.scalars(
            select(Month).where(Month.track_id == user.selected_track_id).order_by(Month.position)
        ).all()
        for month in months:
            lesson_ids = list(
                db.scalars(
                    select(Lesson.id)
                    .join(Module, Module.id == Lesson.module_id)
                    .join(Week, Week.id == Module.week_id)
                    .where(Week.month_id == month.id, Lesson.is_published.is_(True))
                ).all()
            )
            done = 0
            if lesson_ids:
                done = int(
                    db.scalar(
                        select(func.count())
                        .select_from(LessonCompletion)
                        .where(
                            LessonCompletion.user_id == user.id,
                            LessonCompletion.lesson_id.in_(lesson_ids),
                        )
                    )
                    or 0
                )
            lessons_total += len(lesson_ids)
            lessons_done += done
            months_payload.append(
                {
                    "title": month.title,
                    "position": month.position,
                    "completed": done,
                    "total": len(lesson_ids),
                    "percent": round(100 * done / len(lesson_ids), 1) if lesson_ids else 0.0,
                }
            )

        activities = db.scalars(
            select(Activity)
            .where(
                Activity.kind.in_((ACTIVITY_WEEKLY_ASSESSMENT, ACTIVITY_BOSS_LEVEL)),
                Activity.is_published.is_(True),
            )
            .order_by(Activity.id)
        ).all()
        for activity in activities:
            if _activity_track(db, activity) != user.selected_track_id:
                continue
            attempts = db.scalars(
                select(ActivityAttempt)
                .where(
                    ActivityAttempt.user_id == user.id,
                    ActivityAttempt.activity_id == activity.id,
                )
                .order_by(ActivityAttempt.attempt_no)
            ).all()
            best = max((attempt.score or 0) for attempt in attempts) if attempts else None
            assessments.append(
                {
                    "id": activity.id,
                    "title": activity.title,
                    "kind": activity.kind,
                    "attempts": len(attempts),
                    "best_score": best,
                    "passed": any(attempt.passed for attempt in attempts),
                    "pass_score": activity.pass_score,
                }
            )

        exercises_total = len(
            [
                activity
                for activity in db.scalars(
                    select(Activity).where(
                        Activity.kind.in_(("practice", "challenge")), Activity.is_published.is_(True)
                    )
                ).all()
                if _activity_track(db, activity) == user.selected_track_id
            ]
        )
        exercises_passed = int(
            db.scalar(
                select(func.count(func.distinct(ActivityAttempt.activity_id))).where(
                    ActivityAttempt.user_id == user.id, ActivityAttempt.passed.is_(True)
                )
            )
            or 0
        )

        projects = db.execute(
            select(Project, Month)
            .join(Month, Month.id == Project.month_id)
            .where(Month.track_id == user.selected_track_id)
            .order_by(Month.position)
        ).all()
        project_payload = []
        boss_passed = 0
        for project, month in projects:
            submission = db.scalar(
                select(Submission)
                .where(Submission.user_id == user.id, Submission.project_id == project.id)
                .order_by(Submission.attempt_no.desc())
            )
            if submission is not None and submission.status == "passed":
                boss_passed += 1
            project_payload.append(
                {
                    "id": project.id,
                    "title": project.title,
                    "month_title": month.title,
                    "status": submission.status if submission else "not_started",
                    "attempts": submission.attempt_no if submission else 0,
                }
            )

        requirements = db.scalars(
            select(CertificateRequirement)
            .where(CertificateRequirement.track_id == user.selected_track_id)
            .order_by(CertificateRequirement.position)
        ).all()
        requirement_rows: list[RequirementProgress] = []
        for requirement in requirements:
            if requirement.kind == "lessons_completed":
                current = round(100 * lessons_done / lessons_total, 1) if lessons_total else 0.0
            elif requirement.kind == "assessments_passed":
                graded = [row for row in assessments if row["kind"] == ACTIVITY_WEEKLY_ASSESSMENT]
                current = (
                    round(100 * sum(1 for row in graded if row["passed"]) / len(graded), 1)
                    if graded
                    else 0.0
                )
            elif requirement.kind == "boss_levels_passed":
                current = float(boss_passed)
            else:
                current = 0.0
            requirement_rows.append(
                RequirementProgress(
                    kind=requirement.kind,
                    description=requirement.description,
                    threshold=requirement.threshold,
                    current=current,
                    percent=round(min(100.0, 100 * current / requirement.threshold), 1)
                    if requirement.threshold
                    else 0.0,
                    met=current >= requirement.threshold,
                )
            )
        issued = db.scalar(
            select(Certificate).where(
                Certificate.user_id == user.id,
                Certificate.track_id == user.selected_track_id,
                Certificate.revoked_at.is_(None),
            )
        )
        met = sum(1 for row in requirement_rows if row.met)
        certificate = {
            "requirements": [row.model_dump() for row in requirement_rows],
            "percent": round(100 * met / len(requirement_rows), 1) if requirement_rows else 0.0,
            "issued": issued.issued_at.isoformat() if issued else None,
            "serial": issued.serial if issued else None,
        }
    else:
        exercises_total = 0
        exercises_passed = 0
        project_payload = []

    rank = int(
        db.scalar(
            select(func.count())
            .select_from(UserLevel)
            .where(UserLevel.total_xp > total_xp)
        )
        or 0
    ) + 1
    cohort_size = int(db.scalar(select(func.count()).select_from(UserLevel)) or 0)
    days_active = int(
        db.scalar(select(func.count()).select_from(LearningDay).where(LearningDay.user_id == user.id))
        or 0
    )

    owned = db.scalars(
        select(UserAchievement.achievement_id).where(UserAchievement.user_id == user.id)
    ).all()

    return ProgressRead(
        level=dashboard_service.level_info(total_xp).model_dump(),
        streak={
            "current": streak.current_streak if streak else 0,
            "longest": streak.longest_streak if streak else 0,
            "days_active": days_active,
        },
        lessons_completed=lessons_done,
        lessons_total=lessons_total,
        exercises_passed=exercises_passed,
        exercises_total=exercises_total,
        assessments=assessments,
        projects=project_payload,
        weeks=_weeks(db, user),
        months=months_payload,
        achievements=[{"id": achievement_id} for achievement_id in owned],
        leaderboard_rank=rank,
        cohort_size=cohort_size,
        certificate=certificate,
    )
