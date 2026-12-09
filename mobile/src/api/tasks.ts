import { apiFetch } from '@/api/client';
import { storage } from '@/lib/storage';
import type { 
  TaskOut, TaskCreate, TaskUpdate, CommentOut, Board 
} from '@/types/task';
import type { NotificationOut } from '@/types/notifications';

// --- Задачи ---
export async function getMyNotifications(): Promise<NotificationOut[]> {
  return apiFetch<NotificationOut[]>('/api/teams/notifications/my');
}

export async function getUpcomingTasks(teamId: string): Promise<TaskOut[]> {
  return apiFetch<TaskOut[]>(`/api/tasks/team/${teamId}/upcoming`);
}


export async function listTasks(teamId: string): Promise<TaskOut[]> {
  return apiFetch<TaskOut[]>(`/api/tasks/team/${teamId}`);
}

export async function getTask(taskId: string): Promise<TaskOut> {
  return apiFetch<TaskOut>(`/api/tasks/${taskId}`);
}

export async function createTask(data: TaskCreate): Promise<TaskOut> {
  return apiFetch<TaskOut>('/api/tasks', { 
    method: 'POST', 
    body: JSON.stringify(data) 
  });
}

export async function updateTask(taskId: string, data: TaskUpdate): Promise<TaskOut> {
  return apiFetch<TaskOut>(`/api/tasks/${taskId}`, { 
    method: 'PATCH', 
    body: JSON.stringify(data) 
  });
}

export async function deleteTask(taskId: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/tasks/${taskId}`, { method: 'DELETE' });
}

export async function approveTask(taskId: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/tasks/${taskId}/approve`, { method: 'POST' });
}

// --- Комментарии ---

export async function getTaskComments(taskId: string): Promise<CommentOut[]> {
  return apiFetch<CommentOut[]>(`/api/tasks/${taskId}/comments`);
}

export async function addComment(taskId: string, text: string): Promise<CommentOut> {
  return apiFetch<CommentOut>(`/api/tasks/${taskId}/comments`, { 
    method: 'POST', 
    body: JSON.stringify({ text }) 
  });
}

// --- Подзадачи ---

export async function addSubtask(taskId: string, title: string) {
  return apiFetch(`/api/tasks/${taskId}/subtasks`, { 
    method: 'POST', 
    body: JSON.stringify({ title }) 
  });
}

export async function toggleSubtask(taskId: string, subtaskId: string) {
  return apiFetch(`/api/tasks/${taskId}/subtasks/${subtaskId}`, { method: 'PATCH' });
}

// --- Файлы ---

export async function uploadAttachment(taskId: string, formData: FormData) {
  const token = await storage.getToken();
  return fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/tasks/${taskId}/attachments`, {
    method: 'POST',
    headers: { 
      Authorization: `Bearer ${token}` 
    },
    body: formData,
  });
}
export async function exportTasks(teamId: string) {
  const token = await storage.getToken();
  const res = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/tasks/team/${teamId}/export`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) throw new Error('Ошибка скачивания');
  return res.blob();
}