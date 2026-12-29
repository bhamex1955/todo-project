import { Component, computed, input, output } from '@angular/core';
import { HistoryEntry } from '../../models/todo.model';
import { DatePipe } from '@angular/common';

@Component({
  imports: [DatePipe],
  selector: 'app-history-item',
  styleUrl: './history-item.component.css',
  templateUrl: './history-item.component.html',
})
export class HistoryItemComponent {
    readonly entry = input.required<HistoryEntry>();
  readonly restore = output<string>();

  readonly badgeKind = computed(() => {
    const action = this.entry().action;
    if (action === 'DELETED' || action === 'CLEARED_COMPLETED') return 'deleted';
    if (action === 'CREATED' || action === 'RESTORED') return 'created';
    return '';
  });
}
