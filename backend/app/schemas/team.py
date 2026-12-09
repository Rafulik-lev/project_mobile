import uuid
from datetime import datetime
from pydantic import BaseModel, EmailStr
from app.models.team import InvitationStatus, ProjectStatus

class RoleCreate(BaseModel):
    name: str
    priority: int = 1
    can_invite: bool = False
    can_kick: bool = False
    can_create_task: bool = True
    can_assign_task: bool = False
    can_manage_roles: bool = False
    can_view_all_tasks: bool = False
    can_edit_tasks: bool = False
    can_delete_tasks: bool = False

class RoleUpdate(RoleCreate):
    pass

class RoleOut(BaseModel):
    id: uuid.UUID
    name: str
    priority: int
    can_invite: bool
    can_kick: bool
    can_create_task: bool
    can_assign_task: bool
    can_manage_roles: bool
    can_view_all_tasks: bool
    can_edit_tasks: bool
    can_delete_tasks: bool
    model_config = {"from_attributes": True}

class TeamCreate(BaseModel):
    name: str
    description: str = ""
    start_date: datetime | None = None
    end_date: datetime | None = None

class TeamUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    status: ProjectStatus | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None

class TeamOut(BaseModel):
    id: uuid.UUID
    name: str
    description: str
    owner_id: uuid.UUID
    status: ProjectStatus
    start_date: datetime | None
    end_date: datetime | None
    model_config = {"from_attributes": True}

class MemberRoleUpdate(BaseModel):
    role_id: uuid.UUID | None

class MemberOut(BaseModel):
    user_id: uuid.UUID
    full_name: str
    role: RoleOut | None
    is_owner: bool
    model_config = {"from_attributes": True}

class InvitationCreate(BaseModel):
    email: EmailStr
    role_id: uuid.UUID | None = None

class InvitationOut(BaseModel):
    id: uuid.UUID
    team_id: uuid.UUID
    team_name: str
    email: str
    role: RoleOut
    status: InvitationStatus
    created_at: datetime
    model_config = {"from_attributes": True}

class NotificationOut(BaseModel):
    id: uuid.UUID
    message: str
    is_read: bool
    created_at: datetime
    model_config = {"from_attributes": True}