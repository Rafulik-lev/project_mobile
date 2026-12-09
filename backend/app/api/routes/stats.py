import uuid
from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.db.session import get_db
from app.models.task import Task, TaskStatus, task_assignees
from app.models.team import TeamMember
from app.models.user import User
from app.api.deps import get_current_user, get_team_member # ИСПРАВЛЕНО

router = APIRouter(prefix="/api/teams", tags=["stats"])

@router.get("/{team_id}/stats")
async def team_stats(team_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await get_team_member(team_id, db, user) # ИСПРАВЛЕНО
    total = await db.scalar(select(func.count(Task.id)).where(Task.team_id == team_id))
    by_status = {}
    for s in TaskStatus:
        by_status[s.value] = await db.scalar(select(func.count(Task.id)).where(Task.team_id == team_id, Task.status == s))
    overdue = await db.scalar(select(func.count(Task.id)).where(Task.team_id == team_id, Task.deadline < datetime.utcnow(), Task.status != TaskStatus.done))
    rows = (await db.execute(
        select(User.id, User.full_name, func.count(Task.id))
        .join(task_assignees, task_assignees.c.user_id == User.id)
        .join(Task, Task.id == task_assignees.c.task_id)
        .where(Task.team_id == team_id, Task.status != TaskStatus.done)
        .group_by(User.id, User.full_name)
    )).all()
    load = [{"user_id": str(r[0]), "full_name": r[1], "active_tasks": r[2]} for r in rows]
    return {"total": total or 0, "by_status": by_status, "overdue": overdue or 0, "load": load}