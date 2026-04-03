import { ApiError, CreateTaskRequest, ProblemDetail, TaskResponse, UpdateTaskStatusRequest } from '../types/tasks';

import axios, { isAxiosError } from 'axios';

const taskApiClient = axios.create({
  baseURL: process.env.TASKS_API_BASE_URL || 'http://localhost:4000',
  headers: {
    Accept: 'application/json',
  },
  timeout: 5000,
});

const isProblemDetail = (value: unknown): value is ProblemDetail => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  return 'detail' in value || 'status' in value || 'title' in value;
};

const toApiError = (error: unknown): ApiError => {
  if (isAxiosError(error)) {
    const problem = isProblemDetail(error.response?.data) ? error.response?.data : undefined;
    const message = problem?.detail || error.message || 'Task API request failed';
    return new ApiError(message, error.response?.status, problem);
  }

  if (error instanceof Error) {
    return new ApiError(error.message);
  }

  return new ApiError('Unknown task API error');
};

export const taskApi = {
  async createTask(payload: CreateTaskRequest): Promise<TaskResponse> {
    try {
      const { data } = await taskApiClient.post<TaskResponse>('/tasks', payload);
      return data;
    } catch (error) {
      throw toApiError(error);
    }
  },

  async deleteTaskById(id: number): Promise<void> {
    try {
      await taskApiClient.delete(`/tasks/${id}`);
    } catch (error) {
      throw toApiError(error);
    }
  },

  async getAllTasks(): Promise<TaskResponse[]> {
    try {
      const { data } = await taskApiClient.get<TaskResponse[]>('/tasks');
      return data;
    } catch (error) {
      throw toApiError(error);
    }
  },

  async getTaskById(id: number): Promise<TaskResponse> {
    try {
      const { data } = await taskApiClient.get<TaskResponse>(`/tasks/${id}`);
      return data;
    } catch (error) {
      throw toApiError(error);
    }
  },

  async updateTaskStatus(id: number, payload: UpdateTaskStatusRequest): Promise<TaskResponse> {
    try {
      const { data } = await taskApiClient.patch<TaskResponse>(`/tasks/${id}/status`, payload);
      return data;
    } catch (error) {
      throw toApiError(error);
    }
  },
};
