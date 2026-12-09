import uuid
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, func
import csv
import io
import os
import shutil
import re

from app.db.session import get_db
from app.models.task import (
    Task, TaskStatus, TaskPriority, TaskScope, 
    TaskApproval, Comment, Subtask, Attachment, ActivityLog, task_assignees
)
from app.models.user import User
from app.models.team import TeamMember, Notification
from app.schemas.task import (
    TaskCreate, TaskUpdate, TaskOut, CommentIn, CommentOut,
    SubtaskCreate, SubtaskOut, AttachmentOut, ActivityLogOut
)
from app.api.deps import get_current_user, get_team_member, require_permission
from app.api.routes.ws import manager

router = APIRouter(prefix="/api/tasks", tags=["tasks"])

UPLOAD_DIR = "static/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

async def _load(db, task_id) -> Task:
    t = await db.get(Task, task_id)
    if not t: raise HTTPException(404, "Task not found")
    return t

@router.post("", response_model=TaskOut)
async def create_task(data: TaskCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await require_permission(data.team_id, db, user, "can_create_task")
    
    if data.assignee_ids and any(str(uid) != str(user.id) for uid in data.assignee_ids):
        await require_permission(data.team_id, db, user, "can_assign_task")

    assignee_ids = data.assignee_ids
    if data.scope == TaskScope.local and not assignee_ids:
        assignee_ids = [user.id]

    requires_approval = data.scope == TaskScope.global_task or (data.scope == TaskScope.local and len(assignee_ids) > 1)
    
    task = Task(
        team_id=data.team_id, title=data.title, description=data.description,
        priority=data.priority, deadline=data.deadline, created_by=user.id,
        scope=data.scope, is_approved=not requires_approval
    )
    
    if assignee_ids:
        task.assignees = list((await db.scalars(select(User).where(User.id.in_(assignee_ids)))).all())

    db.add(task); await db.flush()
    
    if requires_approval:
        if data.scope == TaskScope.global_task:
            members = await db.scalars(select(TeamMember).where(TeamMember.team_id == data.team_id))
            for m in members:
                db.add(TaskApproval(task_id=task.id, user_id=m.user_id, is_approved=False))
        else:
            for assignee in task.assignees:
                db.add(TaskApproval(task_id=task.id, user_id=assignee.id, is_approved=False))
                
    db.add(ActivityLog(task_id=task.id, user_id=user.id, action="created"))
    
    # Уведомляем исполнителей
    for a in task.assignees:
        if a.id != user.id and a.notify_assigned:
            db.add(Notification(user_id=a.id, team_id=task.team_id, task_id=task.id, message=f"Вас назначили на задачу '{task.title}'"))

    await db.commit(); await db.refresh(task)
    await manager.broadcast(str(task.team_id), {"type": "update"})
    return TaskOut.from_orm_task(task)

@router.post("/{task_id}/approve", response_model=TaskOut)
async def approve_task(task_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    t = await _load(db, task_id)
    await get_team_member(t.team_id, db, user)
    
    approval = await db.scalar(select(TaskApproval).where(TaskApproval.task_id == task_id, TaskApproval.user_id == user.id))
    
    if t.scope == TaskScope.local and not approval:
        raise HTTPException(403, "Вы не назначены на эту задачу, чтобы её подтверждать")
        
    if approval and approval.is_approved: raise HTTPException(400, "Вы уже подтвердили")
    
    if not approval: 
        db.add(TaskApproval(task_id=task_id, user_id=user.id, is_approved=True))
    else: 
        approval.is_approved = True
        
    await db.flush()
    all_approvals = await db.scalars(select(TaskApproval).where(TaskApproval.task_id == task_id))
    if all(a.is_approved for a in all_approvals) and len(list(all_approvals)) > 0: 
        t.is_approved = True
        
    await db.commit(); await db.refresh(t)
    await manager.broadcast(str(t.team_id), {"type": "update"})
    return TaskOut.from_orm_task(t)

@router.get("/team/{team_id}", response_model=list[TaskOut])
async def list_tasks(team_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    m = await get_team_member(team_id, db, user)
    is_admin = m.is_owner or (m.role and m.role.can_view_all_tasks)
    
    query = select(Task).where(Task.team_id == team_id)
    
    if not is_admin:
        query = query.where(
            (Task.scope == TaskScope.global_task) | 
            (Task.created_by == user.id) |
            (Task.assignees.any(id=user.id))
        )
        
    res = await db.scalars(query.order_by(Task.deadline.asc().nulls_last()))
    return [TaskOut.from_orm_task(t) for t in res]

@router.get("/team/{team_id}/balance")
async def get_balance(team_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await get_team_member(team_id, db, user)
    
    members = await db.scalars(select(TeamMember).where(TeamMember.team_id == team_id))
    result = []
    
    for m in members:
        u = await db.get(User, m.user_id)
        count = await db.scalar(
            select(func.count(Task.id)).join(task_assignees).where(
                task_assignees.c.user_id == m.user_id,
                Task.team_id == team_id,
                Task.status != TaskStatus.done
            )
        )
        result.append({"user_id": str(u.id), "full_name": u.full_name, "active_tasks": count})
        
    result.sort(key=lambda x: x["active_tasks"])
    return result

@router.patch("/{task_id}", response_model=TaskOut)
async def update_task(task_id: uuid.UUID, data: TaskUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    t = await _load(db, task_id)
    m = await get_team_member(t.team_id, db, user)
    
    is_admin = m.is_owner or (m.role and m.role.can_view_all_tasks)
    is_assignee = any(a.id == user.id for a in t.assignees)
    is_creator = t.created_by == user.id
    
    update_dict = data.model_dump(exclude_unset=True)
    
    if "status" in update_dict and not t.is_approved:
        raise HTTPException(400, "Нельзя менять статус, пока задача не согласована")
    
    if "status" in update_dict and len(update_dict) == 1:
        if not is_admin and not is_assignee and not is_creator:
            raise HTTPException(403, "Вы не можете менять статус этой задачи")
    else:
        can_edit = m.is_owner or (m.role and (m.role.can_edit_tasks or (m.role.can_create_task and is_creator)))
        if not can_edit:
            raise HTTPException(403, "Нет прав на редактирование задачи")

    if "status" in update_dict and t.status != update_dict["status"]:
        # Уведомляем создателя
        if t.created_by != user.id:
            creator = await db.get(User, t.created_by)
            if creator and creator.notify_status:
                db.add(Notification(
                    user_id=creator.id, team_id=t.team_id, task_id=t.id,
                    message=f"{user.full_name} изменил статус задачи '{t.title}' на {update_dict['status'].value}"
                ))
        
        db.add(ActivityLog(task_id=t.id, user_id=user.id, action="status_changed", old_value=t.status.value, new_value=update_dict["status"].value))

    for field, val in update_dict.items():
        if field not in ("assignee_ids", "is_approved"):
            setattr(t, field, val)
            
    if data.assignee_ids is not None:
        t.assignees = list((await db.scalars(select(User).where(User.id.in_(data.assignee_ids)))).all())
        # Уведомляем новых исполнителей
        for a in t.assignees:
            if a.id != user.id and a.notify_assigned:
                db.add(Notification(user_id=a.id, team_id=t.team_id, task_id=t.id, message=f"Вас назначили на задачу '{t.title}'"))
        
    await db.commit(); await db.refresh(t)
    await manager.broadcast(str(t.team_id), {"type": "update"})
    return TaskOut.from_orm_task(t)

@router.delete("/{task_id}")
async def delete_task(task_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    t = await _load(db, task_id)
    if t.status == TaskStatus.done: raise HTTPException(400, "Нельзя удалить выполненную задачу")
    m = await get_team_member(t.team_id, db, user)
    
    can_delete = m.is_owner or (m.role and m.role.can_delete_tasks) or t.created_by == user.id
    if not can_delete:
        raise HTTPException(403, "Нет прав на удаление")
        
    team_id = t.team_id
    await db.delete(t); await db.commit()
    await manager.broadcast(str(team_id), {"type": "update"})
    return {"ok": True}

@router.post("/{task_id}/comments", response_model=CommentOut)
async def add_comment(task_id: uuid.UUID, data: CommentIn, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    t = await _load(db, task_id)
    await get_team_member(t.team_id, db, user)
    
    c = Comment(task_id=task_id, author_id=user.id, text=data.text)
    db.add(c); await db.flush()
    
    # Парсим упоминания @username
    mentions = re.findall(r'@(\w+)', data.text)
    for username in mentions:
        target_user = await db.scalar(select(User).where(User.full_name == username))
        if target_user and target_user.id != user.id:
            db.add(Notification(
                user_id=target_user.id, team_id=t.team_id, task_id=t.id,
                message=f"{user.full_name} упомянул вас в задаче '{t.title}'"
            ))

    await db.commit(); await db.refresh(c)
    await manager.broadcast(str(t.team_id), {"type": "update"})
    return CommentOut.from_orm_comment(c)

@router.get("/{task_id}/comments", response_model=list[CommentOut])
async def get_comments(task_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    t = await _load(db, task_id)
    await get_team_member(t.team_id, db, user)
    res = await db.scalars(select(Comment).where(Comment.task_id == task_id).order_by(Comment.created_at.asc()))
    return [CommentOut.from_orm_comment(c) for c in res]

@router.post("/{task_id}/subtasks", response_model=SubtaskOut)
async def add_subtask(task_id: uuid.UUID, data: SubtaskCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    t = await _load(db, task_id)
    await get_team_member(t.team_id, db, user)
    st = Subtask(task_id=task_id, title=data.title)
    db.add(st); await db.commit(); await db.refresh(st)
    return st

@router.patch("/{task_id}/subtasks/{subtask_id}", response_model=SubtaskOut)
async def toggle_subtask(task_id: uuid.UUID, subtask_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    t = await _load(db, task_id)
    await get_team_member(t.team_id, db, user)
    st = await db.get(Subtask, subtask_id)
    if not st or st.task_id != task_id: raise HTTPException(404, "Subtask not found")
    st.is_completed = not st.is_completed
    await db.commit(); await db.refresh(st)
    return st

@router.post("/{task_id}/attachments", response_model=AttachmentOut)
async def upload_attachment(task_id: uuid.UUID, file: UploadFile = File(...), db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    t = await _load(db, task_id)
    await get_team_member(t.team_id, db, user)
    
    safe_filename = f"{uuid.uuid4()}_{file.filename}"
    file_path = os.path.join(UPLOAD_DIR, safe_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    att = Attachment(task_id=task_id, filename=file.filename, file_url=f"/{UPLOAD_DIR}/{safe_filename}")
    db.add(att); await db.commit(); await db.refresh(att)
    return att

@router.get("/{task_id}/activity", response_model=list[ActivityLogOut])
async def get_activity(task_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    t = await _load(db, task_id)
    await get_team_member(t.team_id, db, user)
    res = await db.scalars(select(ActivityLog).where(ActivityLog.task_id == task_id).order_by(ActivityLog.created_at.desc()))
    return [ActivityLogOut.from_orm_log(l) for l in res]

@router.get("/team/{team_id}/upcoming", response_model=list[TaskOut])
async def upcoming_deadlines(team_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    m = await get_team_member(team_id, db, user)
    is_admin = m.is_owner or (m.role and m.role.can_view_all_tasks)
    
    # Показываем ВСЕ задачи с дедлайном (не только за 2 дня)
    query = select(Task).where(Task.team_id == team_id, Task.status != TaskStatus.done, Task.deadline.is_not(None))
    
    if not is_admin:
        query = query.where(or_(Task.assignees.any(id=user.id), Task.created_by == user.id))
        
    res = await db.scalars(query.order_by(Task.deadline.asc()))
    return [TaskOut.from_orm_task(t) for t in res]

@router.get("/team/{team_id}/export")
async def export_tasks_csv(team_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    m = await get_team_member(team_id, db, user)
    is_admin = m.is_owner or (m.role and m.role.can_view_all_tasks)
    
    query = select(Task).where(Task.team_id == team_id)
    if not is_admin:
        query = query.where(
            (Task.scope == TaskScope.global_task) | 
            (Task.created_by == user.id) |
            (Task.assignees.any(id=user.id))
        )
        
    res = await db.scalars(query.order_by(Task.deadline.asc().nulls_last()))
    tasks = list(res)
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Название", "Описание", "Статус", "Приоритет", "Дедлайн", "Исполнители"])
    
    for t in tasks:
        assignees = ", ".join([u.full_name for u in t.assignees])
        deadline_str = t.deadline.strftime("%Y-%m-%d %H:%M") if t.deadline else "Нет"
        writer.writerow([t.id, t.title, t.description, t.status.value, t.priority.value, deadline_str, assignees])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]), 
        media_type="text/csv", 
        headers={"Content-Disposition": f"attachment; filename=team_{team_id}_tasks.csv"}
    )