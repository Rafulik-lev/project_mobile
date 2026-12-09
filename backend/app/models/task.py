import uuid, enum
from datetime import datetime
from sqlalchemy import String, ForeignKey, Enum, DateTime, Text, Table, Column, Boolean, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base

class TaskScope(str, enum.Enum):
    global_task = "global"
    local = "local"

class TaskStatus(str, enum.Enum):
    todo="todo"; in_progress="in_progress"; done="done"; blocked="blocked"

class TaskPriority(str, enum.Enum):
    low="low"; medium="medium"; high="high"

task_assignees = Table(
    "task_assignees", Base.metadata,
    Column("task_id", ForeignKey("tasks.id"), primary_key=True),
    Column("user_id", ForeignKey("users.id"), primary_key=True),
)

class TaskApproval(Base):
    __tablename__ = "task_approvals"
    task_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tasks.id"), primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), primary_key=True)
    is_approved: Mapped[bool] = mapped_column(Boolean, default=True)
    user = relationship("User", lazy="joined")

class Subtask(Base):
    __tablename__ = "subtasks"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    task_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tasks.id"))
    title: Mapped[str] = mapped_column(String(255))
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False)
    task = relationship("Task", back_populates="subtasks")

class Attachment(Base):
    __tablename__ = "attachments"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    task_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tasks.id"))
    filename: Mapped[str] = mapped_column(String(255))
    file_url: Mapped[str] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    task = relationship("Task", back_populates="attachments")

class ActivityLog(Base):
    __tablename__ = "activity_logs"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    task_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tasks.id"))
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(100))
    old_value: Mapped[str | None] = mapped_column(String(255), nullable=True)
    new_value: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    
    task = relationship("Task", back_populates="activity_logs")
    user = relationship("User", lazy="joined")

class Task(Base):
    __tablename__ = "tasks"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    team_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("teams.id"), index=True)
    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[TaskStatus] = mapped_column(Enum(TaskStatus), default=TaskStatus.todo)
    priority: Mapped[TaskPriority] = mapped_column(Enum(TaskPriority), default=TaskPriority.medium)
    scope: Mapped[TaskScope] = mapped_column(Enum(TaskScope), default=TaskScope.local)
    is_approved: Mapped[bool] = mapped_column(Boolean, default=True)
    deadline: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_by: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    team = relationship("Team", back_populates="tasks")
    assignees = relationship("User", secondary=task_assignees, lazy="selectin")
    comments = relationship("Comment", back_populates="task", cascade="all, delete-orphan", lazy="selectin")
    approvals = relationship("TaskApproval", cascade="all, delete-orphan", lazy="selectin")
    
    subtasks = relationship("Subtask", back_populates="task", cascade="all, delete-orphan", lazy="selectin")
    attachments = relationship("Attachment", back_populates="task", cascade="all, delete-orphan", lazy="selectin")
    activity_logs = relationship("ActivityLog", back_populates="task", cascade="all, delete-orphan", lazy="selectin")

class Comment(Base):
    __tablename__ = "comments"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    task_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tasks.id"), index=True)
    author_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    text: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    task = relationship("Task", back_populates="comments")
    author = relationship("User", lazy="joined")