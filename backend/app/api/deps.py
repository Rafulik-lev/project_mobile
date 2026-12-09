from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.core.security import decode_token
from app.models.user import User
from app.models.team import TeamMember, Team

oauth2 = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

async def get_current_user(token: str = Depends(oauth2), db: AsyncSession = Depends(get_db)) -> User:
    try: user_id = decode_token(token)
    except Exception: raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token")
    user = await db.get(User, user_id)
    if not user: raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User not found")
    return user

async def get_team_member(team_id, db, user) -> TeamMember:
    m = await db.scalar(select(TeamMember).where(TeamMember.team_id == team_id, TeamMember.user_id == user.id))
    if not m: raise HTTPException(403, "Вы не участник команды")
    return m

async def get_user_priority(team_id, db, user) -> int:
    m = await db.scalar(select(TeamMember).where(TeamMember.team_id == team_id, TeamMember.user_id == user.id))
    if m and m.is_owner:
        return 1000
    if not m or not m.role:
        return 0
    return m.role.priority

async def require_permission(team_id, db, user, permission: str):
    m = await db.scalar(select(TeamMember).where(TeamMember.team_id == team_id, TeamMember.user_id == user.id))
    if not m: raise HTTPException(403, "Вы не участник")
    if m.is_owner: return True
    if not m.role or not getattr(m.role, permission, False):
        raise HTTPException(403, f"Нет прав на {permission}")
    return True