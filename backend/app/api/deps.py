"""Shared FastAPI dependencies — auth/tenant injectors come in Phase 1."""

from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db

__all__ = ["get_db", "AsyncSession", "AsyncGenerator"]
