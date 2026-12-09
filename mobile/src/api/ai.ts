import { apiFetch } from '@/api/client';
import type {
  AITaskDraft,
  AssigneesResponse,
  ConflictResponse,
  SummaryResponse,
} from '@/types/ai';

export async function parseTask(teamId: string, text: string): Promise<AITaskDraft> {
  return apiFetch<AITaskDraft>('/api/ai/parse-task', {
    method: 'POST',
    body: JSON.stringify({ team_id: teamId, text }),
  });
}

export async function suggestAssignees(teamId: string, text: string): Promise<AssigneesResponse> {
  return apiFetch<AssigneesResponse>('/api/ai/suggest-assignees', {
    method: 'POST',
    body: JSON.stringify({ team_id: teamId, text }),
  });
}

export async function checkConflicts(teamId: string): Promise<ConflictResponse> {
  return apiFetch<ConflictResponse>('/api/ai/check-conflicts', {
    method: 'POST',
    body: JSON.stringify({ team_id: teamId, text: '' }),
  });
}

export async function summarize(teamId: string, days = 7): Promise<SummaryResponse> {
  return apiFetch<SummaryResponse>(`/api/ai/summarize?days=${days}`, {
    method: 'POST',
    body: JSON.stringify({ team_id: teamId, text: '' }),
  });
}