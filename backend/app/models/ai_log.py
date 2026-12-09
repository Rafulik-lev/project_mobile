import uuid, enum
from datetime import datetime
from sqlalchemy import ForeignKey, Enum, Text, DateTime, JSON
from sqlalchemy.orm import Mapped, mapped_column
from app.db.base import Base

class AIKind(str, enum.Enum):
    create_task="create_task"; assign="assign"; summarize="summarize"; conflict="conflict"

class AILog(Base):
    __tablename__ = "ai_logs"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    team_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("teams.id"))
    kind: Mapped[AIKind] = mapped_column(Enum(AIKind))
    prompt: Mapped[str] = mapped_column(Text)
    response: Mapped[str] = mapped_column(Text)
    meta: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)