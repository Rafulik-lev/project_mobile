import { apiFetch, apiForm } from '@/api/client';
import type { Token, UserCreate, UserOut } from '@/types/user';
import { storage } from '@/lib/storage';

// POST /api/auth/register
export async function register(data: UserCreate): Promise<UserOut> {
  return apiFetch<UserOut>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// POST /api/auth/login — OAuth2 Password Flow, form-urlencoded
export async function login(email: string, password: string): Promise<string> {
  const token = await apiForm<Token>('/api/auth/login', {
    username: email, // FastAPI OAuth2PasswordRequestForm ждёт "username"
    password,
  });
  return token.access_token;
}

// GET /api/auth/me
export async function me(): Promise<UserOut> {
  return apiFetch<UserOut>('/api/auth/me');
}
export async function updateProfile(data: { full_name?: string; contact_info?: string }) {
  return apiFetch<UserOut>('/api/auth/me', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function uploadAvatar(formData: FormData) {
  const token = await storage.getToken();
  return fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/auth/me/avatar`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
}