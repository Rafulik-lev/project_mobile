import uuid
from datetime import datetime
from pydantic import BaseModel, field_validator
from app.models.task import TaskStatus, TaskPriority, TaskScope
from app.schemas.user import UserOut

class SubtaskCreate(BaseModel):
    title: str

class SubtaskOut(BaseModel):
    id: uuid.UUID
    title: str
    is_completed: bool
    model_config = {"from_attributes": True}

class AttachmentOut(BaseModel):
    id: uuid.UUID
    filename: str
    file_url: str
    created_at: datetime
    model_config = {"from_attributes": True}

class ActivityLogOut(BaseModel):
    id: uuid.UUID
    user_name: str
    action: str
    old_value: str | None
    new_value: str | None
    created_at: datetime
    
    @classmethod
    def from_orm_log(cls, log):
        return cls(
            id=log.id, user_name=log.user.full_name, action=log.action,
            old_value=log.old_value, new_value=log.new_value, created_at=log.created_at
        )

class TaskCreate(BaseModel):
    team_id: uuid.UUID
    title: str
    description: str = ""
    priority: TaskPriority = TaskPriority.medium
    scope: TaskScope = TaskScope.local
    deadline: datetime
    assignee_ids: list[uuid.UUID] = []

class TaskUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    deadline: datetime | None = None
    assignee_ids: list[uuid.UUID] | None = None
    is_approved: bool | None = None

class CommentIn(BaseModel):
    text: str

class CommentOut(BaseModel):
    id: uuid.UUID
    author_id: uuid.UUID
    author_name: str = ""
    author_avatar: str | None = None # НОВОЕ ПОЛЕ
    text: str
    created_at: datetime
    
    @classmethod
    def from_orm_comment(cls, c):
        name = c.author.full_name if hasattr(c, 'author') and c.author else "?"
        avatar = c.author.avatar_url if hasattr(c, 'author') and c.author else None
        return cls(
            id=c.id, author_id=c.author_id, author_name=name, 
            author_avatar=avatar, text=c.text, created_at=c.created_at
        )

class TaskApprovalOut(BaseModel):
    user_id: uuid.UUID
    full_name: str = ""
    is_approved: bool
    
    @classmethod
    def from_orm_approval(cls, approval):
        return cls(user_id=approval.user_id, full_name=approval.user.full_name if approval.user else "?", is_approved=approval.is_approved)

class TaskOut(BaseModel):
    id: uuid.UUID
    team_id: uuid.UUID
    title: str
    description: str
    status: TaskStatus
    priority: TaskPriority
    scope: TaskScope
    is_approved: bool
    deadline: datetime | None
    created_by: uuid.UUID
    created_at: datetime
    assignees: list[UserOut] = []
    approvals: list[TaskApprovalOut] = []
    subtasks: list[SubtaskOut] = []
    attachments: list[AttachmentOut] = []
    activity_logs: list[ActivityLogOut] = []
    
    @classmethod
    def from_orm_task(cls, task):
        return cls(
            id=task.id, team_id=task.team_id, title=task.title, description=task.description,
            status=task.status, priority=task.priority, scope=task.scope, is_approved=task.is_approved,
            deadline=task.deadline, created_by=task.created_by, created_at=task.created_at,
            assignees=task.assignees, 
            approvals=[TaskApprovalOut.from_orm_approval(a) for a in task.approvals],
            subtasks=task.subtasks,
            attachments=task.attachments,
            activity_logs=[ActivityLogOut.from_orm_log(l) for l in task.activity_logs]
        )

TaskOut.model_rebuild()