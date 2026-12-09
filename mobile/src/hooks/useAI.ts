import { useCallback, useState } from 'react';
import * as ai from '@/api/ai';
import { errorMessage } from '@/lib/errors';

export function useAI() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async <T,>(fn: () => Promise<T>): Promise<T | null> => {
    setIsLoading(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(errorMessage(e));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    error,
    parseTask: (teamId: string, text: string) => run(() => ai.parseTask(teamId, text)),
    suggestAssignees: (teamId: string, text: string) => run(() => ai.suggestAssignees(teamId, text)),
    checkConflicts: (teamId: string) => run(() => ai.checkConflicts(teamId)),
    summarize: (teamId: string, days?: number) => run(() => ai.summarize(teamId, days)),
  };
}