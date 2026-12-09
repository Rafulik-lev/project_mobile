import uuid
from pydantic import BaseModel

class AITextIn(BaseModel):
    team_id: uuid.UUID
    text: str

class AITaskDraft(BaseModel):
    title: str
    description: str = ""
    deadline: str | None = None
    priority: str = "medium"
    assignee_hint: str | None = None

class AssigneeSuggestion(BaseModel):
    user_id: uuid.UUID
    full_name: str
    reason: str

class AssigneesResponse(BaseModel):
    suggestions: list[AssigneeSuggestion]

class ConflictItem(BaseModel):
    user_id: uuid.UUID
    full_name: str
    task_ids: list[uuid.UUID]
    message: str

class ConflictResponse(BaseModel):
    conflicts: list[ConflictItem]
    ai_summary: str

class SummaryResponse(BaseModel):
    period_days: int
    stats: dict
    ai_summary: str