import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.models.team import Team, TeamMember, TeamRole, TeamInvitation, InvitationStatus, ProjectStatus, Notification
from app.models.user import User
from app.schemas.team import *
from app.api.deps import get_current_user, get_team_member, get_user_priority, require_permission
from app.api.routes.ws import manager

router = APIRouter(prefix="/api/teams", tags=["teams"])

@router.post("", response_model=TeamOut)
async def create_team(data: TeamCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    team = Team(name=data.name, description=data.description, owner_id=user.id, start_date=data.start_date, end_date=data.end_date)
    db.add(team); await db.flush()
    
    db.add(TeamMember(team_id=team.id, user_id=user.id, is_owner=True, role_id=None))
    
    # Роль "Участник" (может приглашать, но не может кикать/менять роли)
    default_role = TeamRole(team_id=team.id, name="Участник", priority=1, can_create_task=True, can_invite=True)
    db.add(default_role)
    
    await db.commit(); await db.refresh(team)
    return team

@router.get("", response_model=list[TeamOut])
async def my_teams(status: ProjectStatus | None = None, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    query = select(Team).join(TeamMember).where(TeamMember.user_id == user.id)
    if status:
        query = query.where(Team.status == status)
    res = await db.scalars(query)
    return list(res)

@router.patch("/{team_id}", response_model=TeamOut)
async def update_team(team_id: uuid.UUID, data: TeamUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await require_permission(team_id, db, user, "can_manage_roles")
    team = await db.get(Team, team_id)
    if not team: raise HTTPException(404, "Team not found")
    
    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(team, field, val)
    await db.commit(); await db.refresh(team)
    return team

@router.delete("/{team_id}/leave")
async def leave_team(team_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    m = await get_team_member(team_id, db, user)
    if m.is_owner:
        raise HTTPException(400, "Владелец не может выйти из команды. Передайте права или удалите команду.")
    
    await db.delete(m)
    await db.commit()
    return {"ok": True}

@router.post("/{team_id}/transfer-owner/{new_owner_id}")
async def transfer_ownership(team_id: uuid.UUID, new_owner_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    current_owner = await db.scalar(select(TeamMember).where(TeamMember.team_id == team_id, TeamMember.user_id == user.id, TeamMember.is_owner == True))
    if not current_owner: raise HTTPException(403, "Только владелец может передать права")
    new_owner = await db.scalar(select(TeamMember).where(TeamMember.team_id == team_id, TeamMember.user_id == new_owner_id))
    if not new_owner: raise HTTPException(404, "Новый владелец не найден в команде")
    
    current_owner.is_owner = False
    new_owner.is_owner = True
    new_owner.role_id = None
    
    team = await db.get(Team, team_id)
    team.owner_id = new_owner_id
    await db.commit()
    return {"ok": True}

@router.post("/{team_id}/roles", response_model=RoleOut)
async def create_role(team_id: uuid.UUID, data: RoleCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await require_permission(team_id, db, user, "can_manage_roles")
    my_priority = await get_user_priority(team_id, db, user)
    if data.priority >= my_priority:
        raise HTTPException(403, "Нельзя создать роль выше или равной вашей")
    role = TeamRole(team_id=team_id, **data.model_dump())
    db.add(role); await db.commit(); await db.refresh(role)
    return role

@router.patch("/{team_id}/roles/{role_id}", response_model=RoleOut)
async def update_role(team_id: uuid.UUID, role_id: uuid.UUID, data: RoleUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await require_permission(team_id, db, user, "can_manage_roles")
    my_priority = await get_user_priority(team_id, db, user)
    
    role = await db.get(TeamRole, role_id)
    if not role: raise HTTPException(404, "Роль не найдена")
    if role.name == "Участник": raise HTTPException(400, "Базовую роль нельзя редактировать")
    if role.priority >= my_priority: raise HTTPException(403, "Нельзя редактировать роль выше вашей")

    update_data = data.model_dump(exclude_unset=True)
    if "priority" in update_data and update_data["priority"] >= my_priority:
        raise HTTPException(403, "Нельзя установить вес выше вашего")

    for field, val in update_data.items():
        setattr(role, field, val)

    await db.commit(); await db.refresh(role)
    return role

@router.get("/{team_id}/roles", response_model=list[RoleOut])
async def list_roles(team_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await get_team_member(team_id, db, user)
    res = await db.scalars(select(TeamRole).where(TeamRole.team_id == team_id).order_by(TeamRole.priority.asc()))
    return list(res)

@router.delete("/{team_id}/roles/{role_id}")
async def delete_role(team_id: uuid.UUID, role_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await require_permission(team_id, db, user, "can_manage_roles")
    role = await db.get(TeamRole, role_id)
    if not role: raise HTTPException(404, "Не найдена")
    if role.name == "Участник": raise HTTPException(400, "Нельзя удалить базовую роль")
    
    my_priority = await get_user_priority(team_id, db, user)
    if role.priority >= my_priority: raise HTTPException(403, "Нельзя удалить роль выше вашей")
        
    used = await db.scalar(select(TeamMember).where(TeamMember.role_id == role_id))
    if used: raise HTTPException(400, "Роль используется участниками")
    await db.delete(role); await db.commit()
    return {"ok": True}

@router.get("/{team_id}/members", response_model=list[MemberOut])
async def list_members(team_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await get_team_member(team_id, db, user)
    rows = (await db.execute(select(TeamMember, User).join(User).where(TeamMember.team_id == team_id))).all()
    return [MemberOut(user_id=u.id, full_name=u.full_name, role=m.role, is_owner=m.is_owner) for m, u in rows]

@router.patch("/{team_id}/members/{user_id}/role", response_model=MemberOut)
async def update_member_role(team_id: uuid.UUID, user_id: uuid.UUID, data: MemberRoleUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await require_permission(team_id, db, user, "can_manage_roles")
    my_priority = await get_user_priority(team_id, db, user)
    target_member = await db.scalar(select(TeamMember).where(TeamMember.team_id == team_id, TeamMember.user_id == user_id))
    if not target_member: raise HTTPException(404, "Не найден")
    if target_member.is_owner: raise HTTPException(403, "Нельзя менять роль владельца")
    
    target_priority = target_member.role.priority if target_member.role else 0
    if target_priority >= my_priority:
        raise HTTPException(403, "Нельзя менять роль равного или вышестоящего")

    if data.role_id:
        new_role = await db.get(TeamRole, data.role_id)
        if not new_role or new_role.priority >= my_priority:
            raise HTTPException(403, "Нельзя выдать роль выше или равную вашей")
        target_member.role_id = data.role_id
    else:
        default_role = await db.scalar(select(TeamRole).where(TeamRole.team_id == team_id, TeamRole.name == "Участник"))
        target_member.role_id = default_role.id if default_role else None

    await db.commit(); await db.refresh(target_member)
    u = await db.get(User, user_id)
    return MemberOut(user_id=u.id, full_name=u.full_name, role=target_member.role, is_owner=False)

@router.delete("/{team_id}/members/{user_id}")
async def kick_member(team_id: uuid.UUID, user_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await require_permission(team_id, db, user, "can_kick")
    my_priority = await get_user_priority(team_id, db, user)
    target_member = await db.scalar(select(TeamMember).where(TeamMember.team_id == team_id, TeamMember.user_id == user_id))
    if not target_member: raise HTTPException(404, "Не найден")
    if target_member.is_owner: raise HTTPException(403, "Нельзя кикнуть владельца")
    
    target_priority = target_member.role.priority if target_member.role else 0
    if target_priority >= my_priority: raise HTTPException(403, "Нельзя кикнуть равного или вышестоящего")
    await db.delete(target_member); await db.commit()
    return {"ok": True}

@router.post("/{team_id}/invite")
async def invite_user(team_id: uuid.UUID, data: InvitationCreate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    await require_permission(team_id, db, user, "can_invite")
    my_priority = await get_user_priority(team_id, db, user)
    
    if not data.role_id:
        default_role = await db.scalar(select(TeamRole).where(TeamRole.team_id == team_id, TeamRole.name == "Участник"))
        if not default_role: raise HTTPException(400, "Базовая роль не найдена")
        role_id = default_role.id
    else:
        new_role = await db.get(TeamRole, data.role_id)
        if not new_role or new_role.priority >= my_priority:
            raise HTTPException(403, "Нельзя пригласить на роль выше или равную вашей")
        role_id = data.role_id

    inv = TeamInvitation(team_id=team_id, email=data.email, invited_by=user.id, role_id=role_id)
    db.add(inv); await db.commit()
    return {"ok": True}

@router.get("/invitations/my", response_model=list[InvitationOut])
async def my_invitations(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    rows = (await db.execute(select(TeamInvitation, Team).join(Team).where(TeamInvitation.email == user.email, TeamInvitation.status == InvitationStatus.pending))).all()
    return [InvitationOut(id=i.id, team_id=i.team_id, team_name=t.name, email=i.email, role=i.role, status=i.status, created_at=i.created_at) for i, t in rows]

@router.post("/invitations/{inv_id}/respond")
async def respond_invitation(inv_id: uuid.UUID, accept: bool, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    inv = await db.get(TeamInvitation, inv_id)
    if not inv or inv.email != user.email: raise HTTPException(404, "Не найдено")
    if accept:
        inv.status = InvitationStatus.accepted
        db.add(TeamMember(team_id=inv.team_id, user_id=user.id, role_id=inv.role_id, is_owner=False))
    else:
        inv.status = InvitationStatus.declined
    await db.commit()
    return {"ok": True}

@router.get("/notifications/my", response_model=list[NotificationOut])
async def my_notifications(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    res = await db.scalars(select(Notification).where(Notification.user_id == user.id, Notification.is_read == False).order_by(Notification.created_at.desc()).limit(20))
    return list(res)

@router.post("/notifications/{notif_id}/read")
async def read_notification(notif_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    n = await db.get(Notification, notif_id)
    if n and n.user_id == user.id:
        n.is_read = True
        await db.commit()
    return {"ok": True}