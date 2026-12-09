export type AITaskDraft = {
  title: string;
  description: string;
  deadline: string | null;
  priority: string;
  assignee_hint: string | null;
};

export type AssigneeSuggestion = {
  user_id: string;
  full_name: string;
  reason: string;
};

export type AssigneesResponse = {
  suggestions: AssigneeSuggestion[];
};

export type ConflictItem = {
  user_id: string;
  full_name: string;
  task_ids: string[];
  message: string;
};

export type ConflictResponse = {
  conflicts: ConflictItem[];
  ai_summary: string;
};

export type SummaryResponse = {
  period_days: number;
  stats: Record<string, number>;
  ai_summary: string;
};