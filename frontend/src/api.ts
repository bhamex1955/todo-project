import type { Todo, HistoryEntry, UpdateTodoPayload } from './types.js';

const API_BASE_URL = 'http://localhost:3000/api/todos';

interface ApiErrorResponse {
  error?: string;
}

async function extractError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as ApiErrorResponse;
    return data.error || fallback;
  } catch {
    return fallback;
  }
}

export async function fetchTodos(): Promise<Todo[]> {
  const res = await fetch(API_BASE_URL);
  if (!res.ok) throw new Error(await extractError(res, 'Failed to load tasks'));
  return (await res.json()) as Todo[];
}

export async function fetchHistory(): Promise<HistoryEntry[]> {
  const res = await fetch(`${API_BASE_URL}/history`);
  if (!res.ok) throw new Error(await extractError(res, 'Failed to load history'));
  return (await res.json()) as HistoryEntry[];
}

export async function createTodo(title: string, dueDate: string | null): Promise<Todo> {
  const res = await fetch(API_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, dueDate })
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to add task'));
  return (await res.json()) as Todo;
}

export async function updateTodo(id: string, updates: UpdateTodoPayload): Promise<Todo> {
  const res = await fetch(`${API_BASE_URL}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates)
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to update task'));
  return (await res.json()) as Todo;
}

export async function removeTodo(id: string): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to delete task'));
}

export async function clearCompletedTodos(): Promise<void> {
  const res = await fetch(`${API_BASE_URL}?completed=true`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to clear completed tasks'));
}

export async function restoreHistoryTodo(historyId: string): Promise<Todo> {
  const res = await fetch(`${API_BASE_URL}/restore/${historyId}`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to restore task'));
  return (await res.json()) as Todo;
}

export async function clearHistory(): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/history`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to clear history'));
}

export async function shutdownServer(): Promise<{ message: string }> {
  const res = await fetch('http://localhost:3000/api/shutdown', {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to stop backend server'));
  return (await res.json()) as { message: string };
}
