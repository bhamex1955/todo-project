import { Component, computed, input, output, signal } from '@angular/core';
import { Todo, UpdateTodoPayload } from '../../models/todo.model';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [FormsModule ],
  selector: 'app-todo-item',
  styleUrl: './todo-item.component.css',
  templateUrl: './todo-item.component.html',
})
export class TodoItemComponent {
    readonly todo = input.required<Todo>();

  readonly toggle = output<Todo>();
  readonly update = output<{ id: string; changes: UpdateTodoPayload }>();
  readonly delete = output<string>();
  readonly validationError = output<string>();

  readonly isEditing = signal(false);
  readonly editTitle = signal('');
  readonly editDueDate = signal('');

  readonly isOverdue = computed(() => {
    const item = this.todo();
    if (!item.dueDate || item.completed) return false;
    const today = new Date().toISOString().split('T')[0];
    return item.dueDate < today;
  });

  startEdit(): void {
    const item = this.todo();
    this.editTitle.set(item.title);
    this.editDueDate.set(item.dueDate ?? '');
    this.isEditing.set(true);
  }

  cancelEdit(): void {
    this.isEditing.set(false);
  }

  saveEdit(): void {
    const trimmed = this.editTitle().trim();
    if (!trimmed) {
      this.validationError.emit('Task title cannot be empty.');
      return;
    }

    this.update.emit({
      id: this.todo().id,
      changes: {
        title: trimmed,
        dueDate: this.editDueDate() || null,
      },
    });
    this.isEditing.set(false);
  }
}
