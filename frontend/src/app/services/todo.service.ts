import {  Service, computed, inject, signal } from '@angular/core';

import {
  HttpClient,
  HttpErrorResponse,
  httpResource,
} from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  FilterType,
  HistoryEntry,
  Todo,
  UpdateTodoPayload,
  ViewMode,
} from '../models/todo.model';

@Service()
export class TodoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/todos';

  // Reactive GET resources (automatically fetch on creation & expose signals)
  private readonly todosResource = httpResource<Todo[]>(() => this.apiUrl, {
    defaultValue: [],
  });

  private readonly historyResource = httpResource<HistoryEntry[]>(
    () => `${this.apiUrl}/history`,
    { defaultValue: [] },
  );

  // Read-only views of resource values & loading states
  readonly todos = this.todosResource.value.asReadonly();
  readonly history = this.historyResource.value.asReadonly();
  readonly isLoading = computed(
    () => this.todosResource.isLoading() || this.historyResource.isLoading(),
  );

  // UI state signals
  readonly viewMode = signal<ViewMode>('current');
  readonly filter = signal<FilterType>('all');
  readonly sortByDate = signal<boolean>(false);
  readonly mutationError = signal<string>('');
  readonly isStopped = signal<boolean>(false);

  // Unified error message combining initial load errors and mutation errors
  readonly error = computed(() => {
    const mutErr = this.mutationError();
    if (mutErr) return mutErr;

    const loadErr = this.todosResource.error() ?? this.historyResource.error();
    if (!loadErr) return '';
    return this.extractError(loadErr, 'Cannot connect to NestJS API on port 3000.');
  });

  // Derived counters & sorted/filtered lists
  readonly remainingCount = computed(
    () => this.todos().filter((t) => !t.completed).length,
  );

  readonly completedCount = computed(
    () => this.todos().length - this.remainingCount(),
  );

  readonly visibleTodos = computed(() => {
    const currentFilter = this.filter();
    let result = this.todos();

    if (currentFilter === 'active') {
      result = result.filter((t) => !t.completed);
    } else if (currentFilter === 'completed') {
      result = result.filter((t) => t.completed);
    }

    if (!this.sortByDate()) {
      return result;
    }

    return [...result].sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  });

  readonly newestHistoryFirst = computed(() => [...this.history()].reverse());

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      const msg = err.error?.message ?? err.error?.error;
      if (Array.isArray(msg)) return msg.join(', ');
      if (typeof msg === 'string') return msg;
      if (err.status === 0) return 'Cannot connect to NestJS API on port 3000.';
    }
    return fallback;
  }

  reloadAll(): void {
    this.mutationError.set('');
    this.todosResource.reload();
    this.historyResource.reload();
  }

  // Optimistic Create + History Refresh
  async addTodo(title: string, dueDate: string | null): Promise<boolean> {
    this.mutationError.set('');
    const previous = this.todos();
    const tempId = `temp-${crypto.randomUUID()}`;

    const optimisticTodo: Todo = {
      id: tempId,
      title,
      dueDate,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    this.todosResource.value.update((list) => [...list, optimisticTodo]);

    try {
      const created = await firstValueFrom(
        this.http.post<Todo>(this.apiUrl, { title, dueDate }),
      );
      this.todosResource.value.update((list) =>
        list.map((t) => (t.id === tempId ? created : t)),
      );
      this.historyResource.reload();
      return true;
    } catch (err) {
      this.todosResource.value.set(previous);
      this.mutationError.set(this.extractError(err, 'Failed to add task'));
      return false;
    }
  }

  // Optimistic Update + History Refresh
  async updateTodo(id: string, updates: UpdateTodoPayload): Promise<boolean> {
    this.mutationError.set('');
    const previous = this.todos();

    this.todosResource.value.update((list) =>
      list.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    );

    try {
      const updated = await firstValueFrom(
        this.http.patch<Todo>(`${this.apiUrl}/${id}`, updates),
      );
      this.todosResource.value.update((list) =>
        list.map((t) => (t.id === id ? updated : t)),
      );
      this.historyResource.reload();
      return true;
    } catch (err) {
      this.todosResource.value.set(previous);
      this.mutationError.set(this.extractError(err, 'Failed to update task'));
      return false;
    }
  }

  // Optimistic Delete (any active or completed task) + History Refresh
  async removeTodo(id: string): Promise<void> {
    this.mutationError.set('');
    const previous = this.todos();

    this.todosResource.value.update((list) => list.filter((t) => t.id !== id));

    try {
      await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/${id}`));
      this.historyResource.reload();
    } catch (err) {
      this.todosResource.value.set(previous);
      this.mutationError.set(this.extractError(err, 'Failed to delete task'));
    }
  }

  // Optimistic Bulk Clear Completed + History Refresh
  async clearCompleted(): Promise<void> {
    this.mutationError.set('');
    const previous = this.todos();

    this.todosResource.value.update((list) => list.filter((t) => !t.completed));

    try {
      await firstValueFrom(
        this.http.delete<void>(this.apiUrl, { params: { completed: 'true' } }),
      );
      this.historyResource.reload();
    } catch (err) {
      this.todosResource.value.set(previous);
      this.mutationError.set(
        this.extractError(err, 'Failed to clear completed tasks'),
      );
    }
  }

  // Restore a task from history
  async restoreFromHistory(historyId: string): Promise<void> {
    this.mutationError.set('');
    try {
      const restored = await firstValueFrom(
        this.http.post<Todo>(`${this.apiUrl}/restore/${historyId}`, {}),
      );
      this.todosResource.value.update((list) => [...list, restored]);
      this.historyResource.reload();
    } catch (err) {
      this.mutationError.set(this.extractError(err, 'Failed to restore task'));
    }
  }

  // Clear history log
  async clearHistory(): Promise<void> {
    this.mutationError.set('');
    const previous = this.history();
    this.historyResource.value.set([]);

    try {
      await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/history`));
    } catch (err) {
      this.historyResource.value.set(previous);
      this.mutationError.set(this.extractError(err, 'Failed to clear history'));
    }
  }

  // Graceful backend shutdown
  async shutdownApp(): Promise<void> {
    this.mutationError.set('');
    try {
      await firstValueFrom(
        this.http.post<{ message: string }>('http://localhost:3000/api/shutdown', {}),
      );
      this.isStopped.set(true);
    } catch (err) {
      this.mutationError.set(
        this.extractError(err, 'Failed to stop backend server'),
      );
    }
  }
}
