import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { listTeams } from '@/api/teams';
import type { TeamOut } from '@/types/team';
import { useAuth } from '@/context/AuthContext';
import { errorMessage } from '@/lib/errors';

type TeamContextType = {
  teams: TeamOut[];
  currentTeam: TeamOut | null;
  currentTeamId: string | null;
  isLoading: boolean;
  error: string | null;
  filterStatus: string;
  setFilterStatus: (status: string) => void;
  refresh: () => Promise<void>;
  selectTeam: (teamId: string) => void;
};

const TeamContext = createContext<TeamContextType | null>(null);

export function TeamProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const [teams, setTeams] = useState<TeamOut[]>([]);
  const [currentTeamId, setCurrentTeamId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('');

  const refresh = useCallback(async () => {
    if (!token) {
      setTeams([]);
      setCurrentTeamId(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await listTeams(filterStatus);
      setTeams(data);
      setCurrentTeamId((prev) => {
        if (prev && data.some((t) => t.id === prev)) return prev;
        return data[0]?.id ?? null;
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setIsLoading(false);
    }
  }, [token, filterStatus]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const selectTeam = useCallback((teamId: string) => {
    setCurrentTeamId(teamId);
  }, []);

  const currentTeam = useMemo(
    () => teams.find((t) => t.id === currentTeamId) ?? null,
    [teams, currentTeamId],
  );

  const value = useMemo(
    () => ({
      teams,
      currentTeam,
      currentTeamId,
      isLoading,
      error,
      filterStatus,
      setFilterStatus,
      refresh,
      selectTeam,
    }),
    [teams, currentTeam, currentTeamId, isLoading, error, filterStatus, refresh, selectTeam],
  );

  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}

export function useTeam(): TeamContextType {
  const ctx = useContext(TeamContext);
  if (!ctx) throw new Error('useTeam must be used within TeamProvider');
  return ctx;
}