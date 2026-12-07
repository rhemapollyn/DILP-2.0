"""Learner dashboard, leaderboard, quests and achievements."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.dashboard import AchievementCard, DashboardRead, LeaderboardRow, TaskCard
from app.services import dashboard_service

router = APIRouter(tags=["learner"])


@router.get("/dashboard", response_model=DashboardRead, summary="Everything the dashboard needs")
def read_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> DashboardRead:
    return dashboard_service.build_dashboard(db, user)


@router.get("/leaderboard", response_model=list[LeaderboardRow], summary="Top learners by XP")
def read_leaderboard(
    limit: int = Query(default=10, ge=3, le=50),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LeaderboardRow]:
    return dashboard_service.leaderboard(db, user, limit)


@router.get("/quests", response_model=list[TaskCard], summary="Today's daily quests")
def read_quests(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[TaskCard]:
    return dashboard_service.quest_cards(db, user.id)


@router.get("/achievements", response_model=list[AchievementCard], summary="All achievements and unlock state")
def read_achievements(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[AchievementCard]:
    return dashboard_service.achievement_cards(db, user.id)
