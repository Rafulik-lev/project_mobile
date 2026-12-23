import type { UserOut } from '@/types/user';

export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'blocked';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskScope = 'local' | 'global';

export type SubTask = {
  id: string;
  title: string;
  is_completed: boolean;
};

export type Attachment = {
  id: string;
  filename: string;
  file_url: string;
};

export type Approval = {
  user_id: string;
  is_approved: boolean;
};

export type TaskOut = {
  id: string;
  team_id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  scope: TaskScope;
  deadline: string | null;
  created_by: string;
  created_at: string;
  is_approved: boolean;
  assignees: UserOut[];
  approvals: Approval[];
  subtasks?: SubTask[];
  attachments?: Attachment[];
};

export type TaskCreate = {
  team_id: string;
  title: string;
  description?: string;
  priority?: TaskPriority;
  scope?: TaskScope;
  deadline?: string | null;
  assignee_ids?: string[];
};

export type TaskUpdate = {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  deadline?: string | null;
  assignee_ids?: string[];
  is_approved?: boolean;
};

export type CommentOut = {
  id: string;
  author_id: string;
  author_name: string;
  author_avatar: string | null;
  text: string;
  created_at: string;
};

export type Board = Record<TaskStatus, TaskOut[]>;