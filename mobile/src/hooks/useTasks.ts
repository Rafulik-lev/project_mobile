import { useCallback, useEffect, useState } from 'react';
import { listTasks } from '@/api/tasks';
import type { TaskOut } from '@/types/task';
import { errorMessage } from '@/lib/errors';

export function useTasks(teamId: string | null) {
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
      const data = await listTasks(teamId);
      setTasks(data);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setIsLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { tasks, isLoading, error, refresh };
}