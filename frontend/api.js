const API_BASE_URL = 'http://localhost:3000/api/todos';

async function extractError(res, fallback) {
  try {
    const data = await res.json();
    return data.error || fallback;
  } catch {
    return fallback;
  }
}

export async function fetchTodos() {
  const res = await fetch(API_BASE_URL);
  if (!res.ok) throw new Error(await extractError(res, 'Failed to load tasks'));
  return res.json();
}

export async function fetchHistory() {
  const res = await fetch(`${API_BASE_URL}/history`);
  if (!res.ok) throw new Error(await extractError(res, 'Failed to load history'));
  return res.json();
}

export async function createTodo(title, dueDate) {
  const res = await fetch(API_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, dueDate })
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to add task'));
  return res.json();
}

export async function updateTodo(id, updates) {
  const res = await fetch(`${API_BASE_URL}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates)
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to update task'));
  return res.json();
}

export async function removeTodo(id) {
  const res = await fetch(`${API_BASE_URL}/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to delete task'));
}

export async function clearCompletedTodos() {
  const res = await fetch(`${API_BASE_URL}?completed=true`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to clear completed tasks'));
}

export async function restoreHistoryTodo(historyId) {
  const res = await fetch(`${API_BASE_URL}/restore/${historyId}`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to restore task'));
  return res.json();
}

export async function clearHistory() {
  const res = await fetch(`${API_BASE_URL}/history`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await extractError(res, 'Failed to clear history'));
}
export async function shutdownServer() {
  const res = await fetch('http://localhost:3000/api/shutdown', {
    method: 'POST'
  });
  if (!res.ok) throw new Error('Failed to stop backend server');
  return res.json();
}