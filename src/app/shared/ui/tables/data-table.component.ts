import { NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { EmptyStateComponent } from '../states/empty-state.component';
import { SkeletonBlockComponent } from '../loaders/skeleton-block.component';

export interface TableColumn {
  field: string;
  header: string;
  sortable?: boolean;
  width?: string;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor, NgIf, EmptyStateComponent, SkeletonBlockComponent],
  template: `
    <div class="overflow-x-auto rounded-lg border border-gray-200">
      <table class="w-full text-sm text-left">
        <thead class="bg-gray-50 text-gray-600 uppercase text-xs">
          <tr>
            <th
              *ngFor="let col of columns; trackBy: trackColumn"
              [style.width]="col.width"
              class="px-4 py-3 font-medium"
              [class.cursor-pointer]="col.sortable"
              (click)="col.sortable && onSort(col.field)"
            >
              {{ col.header }}
              <span *ngIf="col.sortable && sortField === col.field">
                {{ sortDirection === 'asc' ? '▲' : '▼' }}
              </span>
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 bg-white">
          <!-- Loading state -->
          <ng-container *ngIf="loading">
            <tr *ngFor="let i of skeletonRows; trackBy: trackIndex" class="animate-pulse">
              <td
                *ngFor="let col of columns; trackBy: trackColumn"
                class="px-4 py-3"
              >
                <app-skeleton-block height="1rem"></app-skeleton-block>
              </td>
            </tr>
          </ng-container>

          <!-- Empty state -->
          <tr *ngIf="!loading && data.length === 0">
            <td [colSpan]="columns.length" class="px-4 py-8">
              <app-empty-state [message]="emptyMessage"></app-empty-state>
            </td>
          </tr>

          <!-- Data rows -->
          <tr
            *ngFor="let row of data; trackBy: trackRow"
            class="hover:bg-gray-50 cursor-pointer transition-colors"
            (click)="rowClick.emit(row)"
          >
            <td
              *ngFor="let col of columns; trackBy: trackColumn"
              class="px-4 py-3 text-gray-700"
            >
              {{ getCell(row, col.field) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
})
export class DataTableComponent {
  @Input() columns: TableColumn[] = [];
  @Input() data: unknown[] = [];
  @Input() loading = false;
  @Input() idField = 'id';
  @Input() emptyMessage = 'No data available';
  @Output() sortChange = new EventEmitter<{
    field: string;
    direction: 'asc' | 'desc';
  }>();
  @Output() rowClick = new EventEmitter<unknown>();

  sortField: string | null = null;
  sortDirection: 'asc' | 'desc' = 'asc';
  readonly skeletonRows = Array(5).fill(0);

  trackColumn = (_: number, col: TableColumn) => col.field;
  trackIndex = (i: number) => i;
  trackRow = (_: number, item: unknown): unknown =>
    (item as Record<string, unknown>)[this.idField];

  onSort(field: string): void {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortField = field;
      this.sortDirection = 'asc';
    }
    this.sortChange.emit({ field, direction: this.sortDirection });
  }

  getCell(row: unknown, field: string): unknown {
    return (row as Record<string, unknown>)[field];
  }
}
