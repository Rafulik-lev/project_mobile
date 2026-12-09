import { storage } from '@/lib/storage';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    // FastAPI обычно отдаёт { detail: "..." }
    return typeof data?.detail === 'string' ? data.detail : JSON.stringify(data);
  } catch {
    return `HTTP ${res.status}`;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await storage.getToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (res.status === 401) {
    await storage.removeToken();
  }

  if (!res.ok) {
    throw new ApiError(res.status, await parseError(res));
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;

  return (await res.json()) as T;
}

// Для OAuth2 Password Flow (/api/auth/login) — тело form-urlencoded
export async function apiForm<T>(
  path: string,
  form: Record<string, string>,
): Promise<T> {
  const body = new URLSearchParams(form).toString();

  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!res.ok) {
    throw new ApiError(res.status, await parseError(res));
  }

  return (await res.json()) as T;
}