import { apiFetch } from '@/api/client';
import type { TeamStats } from '@/types/stats';

export async function getTeamStats(teamId: string): Promise<TeamStats> {
  return apiFetch<TeamStats>(`/api/teams/${teamId}/stats`);
}