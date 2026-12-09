import json
import uuid
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.db.session import get_db
from app.models.user import User
from app.models.task import Task, TaskStatus, task_assignees
from app.models.team import TeamMember
from app.models.ai_log import AILog, AIKind
from app.api.deps import get_current_user, get_team_member
from app.schemas.ai import AITextIn, AITaskDraft, SummaryResponse
from app.services import ai_service
from app.core.rate_limit import limiter

router = APIRouter(prefix="/api/ai", tags=["ai"])

@router.post("/parse-task", response_model=AITaskDraft)
@limiter.limit("10/minute")
async def parse_task(request: Request, data: AITextIn, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await get_team_member(data.team_id, db, user)
    try:
        parsed = await ai_service.parse_task(data.text)
    except Exception as e:
        raise HTTPException(502, f"AI error: {e}")
    db.add(AILog(user_id=user.id, team_id=data.team_id, kind=AIKind.create_task,
                 prompt=data.text, response=json.dumps(parsed, ensure_ascii=False)))
    await db.commit()
    return AITaskDraft(**parsed)

@router.post("/summarize", response_model=SummaryResponse)
@limiter.limit("5/minute")
async def summarize(request: Request, data: AITextIn, days: int = 7, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await get_team_member(data.team_id, db, user)
    
    total = await db.scalar(select(func.count(Task.id)).where(Task.team_id == data.team_id))
    done = await db.scalar(select(func.count(Task.id)).where(Task.team_id == data.team_id, Task.status == TaskStatus.done))
    in_progress = await db.scalar(select(func.count(Task.id)).where(Task.team_id == data.team_id, Task.status == TaskStatus.in_progress))
    overdue = await db.scalar(select(func.count(Task.id)).where(Task.team_id == data.team_id, Task.deadline < datetime.utcnow(), Task.status != TaskStatus.done))
    
    stats = {"period_days": days, "total": total or 0, "done": done or 0, "in_progress": in_progress or 0, "overdue": overdue or 0}
    
    try:
        summary = await ai_service.summarize_stats(stats)
    except Exception:
        summary = f"За {days} дн.: всего {total}, сделано {done}, в работе {in_progress}, просрочено {overdue}."
        
    db.add(AILog(user_id=user.id, team_id=data.team_id, kind=AIKind.summarize, prompt=json.dumps(stats), response=summary))
    await db.commit()
    return SummaryResponse(period_days=days, stats=stats, ai_summary=summary)