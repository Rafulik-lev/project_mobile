import { useCallback, useEffect, useState } from 'react';
import { listTasks, type TaskFilters } from '@/api/tasks';
import type { TaskOut } from '@/types/task';
import { errorMessage } from '@/lib/errors';

export function useTasks(teamId: string | null, filters?: TaskFilters) {
  const [tasks, setTasks] = useState<TaskOut[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!teamId) {
      setTasks([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await listTasks(teamId, filters);
      setTasks(data);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setIsLoading(false);
    }
  }, [teamId, JSON.stringify(filters)]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { tasks, isLoading, error, refresh };
}