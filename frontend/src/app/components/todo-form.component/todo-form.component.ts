import { Component, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

export interface AddTodoEvent {
  title: string;
  dueDate: string | null;
}

@Component({
  imports: [FormsModule ],
  selector: 'app-todo-form',
  styleUrl: './todo-form.component.css',
  templateUrl: './todo-form.component.html',
})
export class TodoFormComponent {
  readonly addTodo = output<AddTodoEvent>();

  readonly title = signal('');
  readonly dueDate = signal('');

  handleSubmit(): void {
    const trimmed = this.title().trim();
    if (!trimmed) return;

    this.addTodo.emit({
      title: trimmed,
      dueDate: this.dueDate() || null,
    });

    this.title.set('');
    this.dueDate.set('');
  }

}
