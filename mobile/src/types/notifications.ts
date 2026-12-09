export type NotificationOut = {
  id: string;
  message: string;
  is_read: boolean;
  created_at: string;
  task_id?: string;
};