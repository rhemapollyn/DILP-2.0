"""API v1 router aggregation."""

from fastapi import APIRouter

from app.api.v1 import auth, dashboard, learning, meta, projects, staff, tutor, users

api_router = APIRouter()
api_router.include_router(meta.router)
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(dashboard.router)
api_router.include_router(learning.router)
api_router.include_router(projects.router)
api_router.include_router(staff.facilitator_router)
api_router.include_router(staff.admin_router)
api_router.include_router(tutor.router)
