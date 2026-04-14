import type { ApiError, Project, User, Task } from './types';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';
const tokenKey = 'greening-assessment-token';

function authHeaders() {
  const token = localStorage.getItem(tokenKey);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...options.headers
    },
    ...options
  });

  const text = await response.text();
  const body = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw body as ApiError;
  }

  return body as T;
}

export function getToken(): string | null {
  return localStorage.getItem(tokenKey);
}

export function saveToken(token: string) {
  localStorage.setItem(tokenKey, token);
}

export function clearToken() {
  localStorage.removeItem(tokenKey);
}

export async function login(email: string, password: string): Promise<{ token: string; user: User }> {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
}

export async function register(name: string, email: string, password: string): Promise<{ token: string; user: User }> {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password })
  });
}

export async function fetchProjects(page = 1, limit = 20): Promise<{ projects: Project[]; pagination: { page: number; limit: number; total: number; pages: number; } }> {
  return request(`/projects?page=${page}&limit=${limit}`);
}

export async function fetchProject(id: string): Promise<Project> {
  return request(`/projects/${id}`);
}

export async function createProject(name: string, description: string | null): Promise<Project> {
  return request('/projects', {
    method: 'POST',
    body: JSON.stringify({ name, description })
  });
}

export async function updateTask(id: string, update: Partial<Pick<Task, 'title' | 'description' | 'status' | 'priority' | 'assignee_id' | 'due_date'>>): Promise<Task> {
  return request(`/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(update)
  });
}

export async function updateProject(id: string, update: { name?: string; description?: string | null }): Promise<Project> {
  return request(`/projects/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(update)
  });
}
