import { apiFetch } from '@/api/client';
import type { MemberAdd, MemberOut, TeamCreate, TeamOut } from '@/types/team';

export async function createTeam(data: TeamCreate): Promise<TeamOut> {
  return apiFetch<TeamOut>('/api/teams', { method: 'POST', body: JSON.stringify(data) });
}

export async function listTeams(status?: string): Promise<TeamOut[]> {
  const query = status ? `?status=${status}` : '';
  return apiFetch<TeamOut[]>(`/api/teams${query}`);
}

export async function addMember(teamId: string, data: MemberAdd): Promise<MemberOut> {
  return apiFetch<MemberOut>(`/api/teams/${teamId}/members`, { method: 'POST', body: JSON.stringify(data) });
}

export async function listMembers(teamId: string): Promise<MemberOut[]> {
  return apiFetch<MemberOut[]>(`/api/teams/${teamId}/members`);
}

export async function removeMember(teamId: string, userId: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/teams/${teamId}/members/${userId}`, { method: 'DELETE' });
}

// --- Роли и приглашения ---

export async function getTeamRoles(teamId: string) {
  return apiFetch<any[]>(`/api/teams/${teamId}/roles`);
}

export async function createRole(teamId: string, data: any) {
  return apiFetch<any>(`/api/teams/${teamId}/roles`, { method: 'POST', body: JSON.stringify(data) });
}

export async function updateRole(teamId: string, roleId: string, data: any) {
  return apiFetch<any>(`/api/teams/${teamId}/roles/${roleId}`, { method: 'PATCH', body: JSON.stringify(data) });
}

export async function deleteRole(teamId: string, roleId: string) {
  return apiFetch<{ ok: boolean }>(`/api/teams/${teamId}/roles/${roleId}`, { method: 'DELETE' });
}

export async function inviteMember(teamId: string, email: string, roleId?: string) {
  return apiFetch<any>(`/api/teams/${teamId}/invite`, { method: 'POST', body: JSON.stringify({ email, role_id: roleId }) });
}

export async function changeMemberRole(teamId: string, userId: string, roleId: string) {
  return apiFetch<any>(`/api/teams/${teamId}/members/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ role_id: roleId }) });
}