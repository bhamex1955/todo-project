export interface Todo {
  id: string;
  title: string;
  dueDate: string | null;
  completed: boolean;
  createdAt: string;
}

export type HistoryAction =
  | 'CREATED'
  | 'UPDATED'
  | 'DELETED'
  | 'CLEARED_COMPLETED'
  | 'RESTORED';

export interface HistoryEntry {
  historyId: string;
  action: HistoryAction;
  timestamp: string;
  todo: Todo;
}

export interface UpdateTodoPayload {
  title?: string;
  dueDate?: string | null;
  completed?: boolean;
}

export type ViewMode = 'current' | 'history' | 'both';
export type FilterType = 'all' | 'active' | 'completed';
export type TodoAction = 'toggle' | 'edit' | 'save' | 'cancel' | 'delete';
