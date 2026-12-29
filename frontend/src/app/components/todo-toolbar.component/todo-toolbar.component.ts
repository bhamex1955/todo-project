import { Component, input, output } from '@angular/core';
import { FilterType } from '../../models/todo.model';

@Component({
  imports: [],
  selector: 'app-todo-toolbar',
  styleUrl: './todo-toolbar.component.css',
  templateUrl: './todo-toolbar.component.html',
})
export class TodoToolbarComponent {
    readonly filter = input.required<FilterType>();
  readonly sortByDate = input.required<boolean>();
  readonly completedCount = input.required<number>();

  readonly filterChange = output<FilterType>();
  readonly sortToggle = output<void>();
  readonly clearCompleted = output<void>();

  readonly filters: ReadonlyArray<{ label: string; value: FilterType }> = [
    { label: 'All', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Completed', value: 'completed' },
  ];
}
