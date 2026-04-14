export type User = {
  id: string;
  name: string;
  email: string;
};

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  assignee: User | null;
  assignee_id: string | null;
  created_at: string;
};

export type Project = {
  id: string;
  name: string;
  description: string | null;
  owner: User;
  tasks: Task[];
  created_at: string;
};

export type ApiError = {
  error?: string;
  fields?: Record<string, string>;
};
