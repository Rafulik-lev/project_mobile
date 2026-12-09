export type TeamStats = {
  total: number;
  by_status: Record<string, number>;
  overdue: number;
  load: { user_id: string; full_name: string; active_tasks: number }[];
};