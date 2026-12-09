import uuid
from pydantic import BaseModel, EmailStr

class UserCreate(BaseModel):
    email: EmailStr
    full_name: str
    password: str

class UserUpdate(BaseModel):
    full_name: str | None = None
    password: str | None = None
    contact_info: str | None = None
    timezone: str | None = None
    notify_assigned: bool | None = None
    notify_status: bool | None = None
    notify_deadline: bool | None = None

class UserOut(BaseModel):
    id: uuid.UUID
    email: EmailStr
    full_name: str
    avatar_url: str | None = None
    contact_info: str | None = None
    timezone: str = "Europe/Moscow"
    notify_assigned: bool = True
    notify_status: bool = True
    notify_deadline: bool = True
    model_config = {"from_attributes": True}

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"