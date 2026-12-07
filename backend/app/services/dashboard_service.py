"""Read models for the learner dashboard.

Everything the dashboard shows is derived from facts already in the database:
lesson completions, the XP ledger and the streak row. Nothing here writes, so a
dashboard read can never award XP twice.
"""

from __future__ import annotations

from datetime import UTC, date, datetime, time, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.curriculum import Lesson, Module, Month, Track, Week
from app.models.gamification import (
    Achievement,
    LearningDay,
    Quest,
    QuestProgress,
    Streak,
    UserAchievement,
    UserLevel,
    XpTransaction,
)
from app.models.progress import ActivityAttempt, LessonCompletion
from app.models.user import User
from app.schemas.dashboard import (
    AchievementCard,
    ContinueCard,
    DashboardRead,
    LeaderboardRow,
    LearnerStats,
    LessonNode,
    LevelInfo,
    MonthNode,
    StreakInfo,
    TaskCard,
    TrackSummary,
    WeekNode,
)

XP_PER_LEVEL = 500


def _day_bounds() -> tuple[datetime, datetime]:
    today = datetime.now(UTC).date()
    start = datetime.combine(today, time.min, tzinfo=UTC)
    return start, start + timedelta(days=1)


def _iso(value: datetime | None) -> str | None:
    return value.isoformat() if value is not None else None


def level_info(total_xp: int) -> LevelInfo:
    level = total_xp // XP_PER_LEVEL + 1
    into = total_xp % XP_PER_LEVEL
    return LevelInfo(
        total_xp=total_xp,
        level=level,
        xp_into_level=into,
        xp_for_level=XP_PER_LEVEL,
        percent=round(100 * into / XP_PER_LEVEL, 1),
    )


def _quest_metric(db: Session, user_id: int, metric: str) -> int:
    start, end = _day_bounds()
    if metric == "lessons_completed" or metric == "lessons_reviewed":
        return int(
            db.scalar(
                select(func.count())
                .select_from(LessonCompletion)
                .where(
                    LessonCompletion.user_id == user_id,
                    LessonCompletion.completed_at >= start,
                    LessonCompletion.completed_at < end,
                )
            )
            or 0
        )
    if metric == "exercises_completed":
        return int(
            db.scalar(
                select(func.count())
                .select_from(ActivityAttempt)
                .where(
                    ActivityAttempt.user_id == user_id,
                    ActivityAttempt.passed.is_(True),
                    ActivityAttempt.submitted_at >= start,
                    ActivityAttempt.submitted_at < end,
                )
            )
            or 0
        )
    if metric == "xp_earned":
        return int(
            db.scalar(
                select(func.coalesce(func.sum(XpTransaction.amount), 0)).where(
                    XpTransaction.user_id == user_id,
                    XpTransaction.created_at >= start,
                    XpTransaction.created_at < end,
                )
            )
            or 0
        )
    return 0


def quest_cards(db: Session, user_id: int) -> list[TaskCard]:
    today = date.today()
    quests = db.scalars(
        select(Quest).where(Quest.is_active.is_(True)).order_by(Quest.id)
    ).all()
    claimed = {
        row.quest_id: row
        for row in db.scalars(
            select(QuestProgress).where(
                QuestProgress.user_id == user_id, QuestProgress.quest_date == today
            )
        ).all()
    }

    cards: list[TaskCard] = []
    for quest in quests:
        progress = min(_quest_metric(db, user_id, quest.metric), quest.target)
        row = claimed.get(quest.id)
        cards.append(
            TaskCard(
                id=quest.id,
                code=quest.code,
                title=quest.title,
                description=quest.description,
                progress=progress,
                target=quest.target,
                xp_reward=quest.xp_reward,
                complete=progress >= quest.target,
                claimed=bool(row and row.claimed_at),
            )
        )
    return cards


def achievement_cards(db: Session, user_id: int) -> list[AchievementCard]:
    unlocked = {
        row.achievement_id: row
        for row in db.scalars(
            select(UserAchievement).where(UserAchievement.user_id == user_id)
        ).all()
    }
    achievements = db.scalars(
        select(Achievement).where(Achievement.is_active.is_(True)).order_by(Achievement.id)
    ).all()
    return [
        AchievementCard(
            code=a.code,
            name=a.name,
            description=a.description,
            icon=a.icon,
            xp_reward=a.xp_reward,
            unlocked=a.id in unlocked,
            unlocked_at=_iso(unlocked[a.id].unlocked_at) if a.id in unlocked else None,
        )
        for a in achievements
    ]


def _curriculum_tree(db: Session, track: Track, completed: set[int]) -> list[MonthNode]:
    months = db.scalars(
        select(Month).where(Month.track_id == track.id).order_by(Month.position)
    ).all()
    if not months:
        return []

    month_ids = [m.id for m in months]
    weeks = db.scalars(
        select(Week).where(Week.month_id.in_(month_ids)).order_by(Week.position)
    ).all()
    week_ids = [w.id for w in weeks]

    modules = db.scalars(
        select(Module).where(Module.week_id.in_(week_ids)).order_by(Module.position)
    ).all() if week_ids else []
    module_ids = [m.id for m in modules]

    lessons = db.scalars(
        select(Lesson)
        .where(Lesson.module_id.in_(module_ids), Lesson.is_published.is_(True))
        .order_by(Lesson.position)
    ).all() if module_ids else []

    lessons_by_module: dict[int, list[Lesson]] = {}
    for lesson in lessons:
        lessons_by_module.setdefault(lesson.module_id, []).append(lesson)

    modules_by_week: dict[int, list[Module]] = {}
    for module in modules:
        modules_by_week.setdefault(module.week_id, []).append(module)

    weeks_by_month: dict[int, list[Week]] = {}
    for week in weeks:
        weeks_by_month.setdefault(week.month_id, []).append(week)

    # Sequential unlock: the first published lesson that is not complete is the
    # only node a learner may open. Everything after it stays locked.
    ordered_lessons: list[Lesson] = []
    for month in months:
        for week in weeks_by_month.get(month.id, []):
            for module in modules_by_week.get(week.id, []):
                ordered_lessons.extend(lessons_by_module.get(module.id, []))

    state_by_lesson: dict[int, str] = {}
    current_assigned = False
    for lesson in ordered_lessons:
        if lesson.id in completed:
            state_by_lesson[lesson.id] = "complete"
        elif not current_assigned:
            state_by_lesson[lesson.id] = "current"
            current_assigned = True
        else:
            state_by_lesson[lesson.id] = "locked"

    nodes: list[MonthNode] = []
    for month in months:
        week_nodes: list[WeekNode] = []
        month_total = 0
        month_done = 0
        for week in weeks_by_month.get(month.id, []):
            lesson_nodes: list[LessonNode] = []
            for module in modules_by_week.get(week.id, []):
                for lesson in lessons_by_module.get(module.id, []):
                    month_total += 1
                    if lesson.id in completed:
                        month_done += 1
                    lesson_nodes.append(
                        LessonNode(
                            id=lesson.id,
                            title=lesson.title,
                            description=lesson.description,
                            xp_value=lesson.xp_value,
                            estimated_minutes=lesson.estimated_minutes,
                            state=state_by_lesson.get(lesson.id, "locked"),
                            completed_at=None,
                        )
                    )
            if lesson_nodes:
                week_nodes.append(
                    WeekNode(
                        id=week.id,
                        position=week.position,
                        title=week.title,
                        lessons=lesson_nodes,
                    )
                )

        if month_total and month_done == month_total:
            state = "complete"
        elif month_done > 0 or any(
            n.state == "current" for w in week_nodes for n in w.lessons
        ):
            state = "current"
        else:
            state = "locked"

        nodes.append(
            MonthNode(
                id=month.id,
                position=month.position,
                title=month.title,
                subtitle=month.subtitle,
                state=state,
                progress_percent=round(100 * month_done / month_total, 1) if month_total else 0.0,
                lessons_completed=month_done,
                lessons_total=month_total,
                weeks=week_nodes,
            )
        )
    return nodes


def build_dashboard(db: Session, user: User) -> DashboardRead:
    track = db.get(Track, user.selected_track_id) if user.selected_track_id else None

    level_row = db.get(UserLevel, user.id)
    total_xp = level_row.total_xp if level_row else 0
    streak_row = db.get(Streak, user.id)

    completed_ids = set(
        db.scalars(
            select(LessonCompletion.lesson_id).where(LessonCompletion.user_id == user.id)
        ).all()
    )

    months: list[MonthNode] = []
    all_lessons: dict[int, Lesson] = {}
    if track is not None:
        months = _curriculum_tree(db, track, completed_ids)
        lesson_rows = db.scalars(
            select(Lesson)
            .join(Module, Module.id == Lesson.module_id)
            .join(Week, Week.id == Module.week_id)
            .join(Month, Month.id == Week.month_id)
            .where(Month.track_id == track.id, Lesson.is_published.is_(True))
        ).all()
        all_lessons = {lesson.id: lesson for lesson in lesson_rows}

    continue_lesson: ContinueCard | None = None
    for month in months:
        if month.state == "complete":
            continue
        for week in month.weeks:
            for lesson in week.lessons:
                if lesson.state == "current":
                    continue_lesson = ContinueCard(
                        lesson_id=lesson.id,
                        lesson_title=lesson.title,
                        month_title=month.title,
                        week_title=week.title,
                        estimated_minutes=lesson.estimated_minutes,
                        xp_value=lesson.xp_value,
                    )
                    break
            if continue_lesson:
                break
        if continue_lesson:
            break

    badges = int(
        db.scalar(
            select(func.count())
            .select_from(UserAchievement)
            .where(UserAchievement.user_id == user.id)
        )
        or 0
    )
    days_active = int(
        db.scalar(
            select(func.count())
            .select_from(LearningDay)
            .where(LearningDay.user_id == user.id)
        )
        or 0
    )
    minutes = sum(
        all_lessons[lid].estimated_minutes for lid in completed_ids if lid in all_lessons
    )

    return DashboardRead(
        track=TrackSummary(
            id=track.id,
            slug=track.slug,
            name=track.name,
            tagline=track.tagline,
            accent_color=track.accent_color,
        )
        if track is not None
        else None,
        level=level_info(total_xp),
        streak=StreakInfo(
            current=streak_row.current_streak if streak_row else 0,
            longest=streak_row.longest_streak if streak_row else 0,
            learned_today=bool(
                streak_row and streak_row.last_learning_date == datetime.now(UTC).date()
            ),
            last_learning_date=streak_row.last_learning_date.isoformat()
            if streak_row and streak_row.last_learning_date
            else None,
        ),
        stats=LearnerStats(
            lessons_completed=len(completed_ids),
            lessons_total=len(all_lessons),
            badges=badges,
            minutes_learned=minutes,
            days_active=days_active,
        ),
        continue_lesson=continue_lesson,
        months=months,
        quests=quest_cards(db, user.id),
        achievements=achievement_cards(db, user.id),
    )


def leaderboard(db: Session, user: User, limit: int = 10) -> list[LeaderboardRow]:
    rows = db.execute(
        select(User.id, User.full_name, User.avatar_url, UserLevel.total_xp, UserLevel.level)
        .join(UserLevel, UserLevel.user_id == User.id)
        .where(User.is_active.is_(True))
        .order_by(UserLevel.total_xp.desc(), User.id)
        .limit(limit)
    ).all()

    return [
        LeaderboardRow(
            rank=index,
            user_id=row.id,
            full_name=row.full_name,
            avatar_url=row.avatar_url,
            total_xp=row.total_xp,
            level=row.level,
            is_current_user=row.id == user.id,
        )
        for index, row in enumerate(rows, start=1)
    ]
