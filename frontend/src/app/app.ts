import { Component, computed, inject, signal } from '@angular/core';
import { Todo, UpdateTodoPayload, ViewMode } from './models/todo.model';
import { TodoService } from './services/todo.service';
import { AddTodoEvent, TodoFormComponent } from './components/todo-form.component/todo-form.component';
import { TodoToolbarComponent } from './components/todo-toolbar.component/todo-toolbar.component';
import { TodoItemComponent } from './components/todo-item.component/todo-item.component';
import { HistoryItemComponent } from './components/history-item.component/history-item.component';

@Component({
  imports: [
    TodoFormComponent,
    TodoToolbarComponent,
    TodoItemComponent,
    HistoryItemComponent
  ],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
    readonly store = inject(TodoService);

  readonly showCurrent = computed(
    () => this.store.viewMode() === 'current' || this.store.viewMode() === 'both',
  );

  readonly showHistory = computed(
    () => this.store.viewMode() === 'history' || this.store.viewMode() === 'both',
  );

  setView(mode: ViewMode): void {
    this.store.viewMode.set(mode);
  }

  async onAddTodo(event: AddTodoEvent): Promise<void> {
    await this.store.addTodo(event.title, event.dueDate);
  }

  async onToggleTodo(todo: Todo): Promise<void> {
    await this.store.updateTodo(todo.id, { completed: !todo.completed });
  }

  async onUpdateTodo(event: {
    id: string;
    changes: UpdateTodoPayload;
  }): Promise<void> {
    await this.store.updateTodo(event.id, event.changes);
  }

  async onStopApp(): Promise<void> {
    const confirmed = window.confirm(
      'Are you sure you want to stop the backend server and close the application?',
    );
    if (!confirmed) return;
    await this.store.shutdownApp();
  }
}
