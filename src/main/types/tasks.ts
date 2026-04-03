export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface CreateTaskRequest {
  description?: string;
  dueDate: string;
  status: TaskStatus;
  title: string;
}

export interface ProblemDetail {
  detail?: string;
  instance?: string;
  properties?: Record<string, unknown>;
  status?: number;
  title?: string;
  type?: string;
}

export interface TaskResponse {
  createdDate: string;
  description?: string | null;
  dueDate: string;
  id: number;
  status: TaskStatus;
  title: string;
}

export interface UpdateTaskStatusRequest {
  status: TaskStatus;
}

export class ApiError extends Error {
  problem?: ProblemDetail;
  status?: number;

  constructor(message: string, status?: number, problem?: ProblemDetail) {
    super(message);
    this.name = 'ApiError';
    this.problem = problem;
    this.status = status;
  }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;
