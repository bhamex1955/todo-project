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
