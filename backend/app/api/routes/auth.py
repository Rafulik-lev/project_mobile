import uuid
import base64
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from app.db.session import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserOut, Token, UserUpdate
from app.core.security import hash_password, verify_password, create_access_token
from app.api.deps import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", response_model=UserOut)
async def register(data: UserCreate, db: AsyncSession = Depends(get_db)):
    if await db.scalar(select(User).where(User.email == data.email)):
        raise HTTPException(400, "Email already used")
    user = User(email=data.email, full_name=data.full_name, hashed_password=hash_password(data.password))
    db.add(user); await db.commit(); await db.refresh(user)
    return user

@router.post("/login", response_model=Token)
async def login(form: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    user = await db.scalar(select(User).where(User.email == form.username))
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(401, "Bad credentials")
    return Token(access_token=create_access_token(str(user.id)))

@router.get("/me", response_model=UserOut)
async def me(user: User = Depends(get_current_user)):
    return user

@router.patch("/me", response_model=UserOut)
async def update_profile(data: UserUpdate, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    if data.full_name:
        user.full_name = data.full_name
    if data.password:
        user.hashed_password = hash_password(data.password)
    
    await db.commit(); await db.refresh(user)
    return user

@router.post("/me/avatar", response_model=UserOut)
async def upload_avatar(file: UploadFile = File(...), db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    # Читаем файл
    contents = await file.read()
    
    # Кодируем в Base64
    base64_encoded = base64.b64encode(contents).decode('utf-8')
    
    # Определяем MIME-тип (картинка или что-то другое)
    mime_type = file.content_type or "image/jpeg"
    
    # Формируем Data URL
    user.avatar_url = f"data:{mime_type};base64,{base64_encoded}"
    
    await db.commit()
    await db.refresh(user)
    return user

@router.get("/users", response_model=list[UserOut])
async def list_users(search: str = "", db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    query = select(User)
    if search:
        query = query.where(or_(User.email.ilike(f"%{search}%"), User.full_name.ilike(f"%{search}%")))
    res = await db.scalars(query.limit(10))
    return list(res)