import { NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor, NgIf],
  template: `
    <div
      class="flex items-center justify-between px-4 py-3 border-t border-gray-200 text-sm"
    >
      <span class="text-gray-600">
        Showing {{ startItem }}–{{ endItem }} of {{ total }}
      </span>
      <div class="flex items-center gap-2">
        <select
          class="border border-gray-300 rounded px-2 py-1 text-sm"
          aria-label="Rows per page"
          (change)="pageSizeChange.emit(+$any($event.target).value)"
        >
          <option *ngFor="let s of pageSizes" [value]="s" [selected]="s === pageSize">
            {{ s }} / page
          </option>
        </select>
        <button
          class="px-2 py-1 rounded border border-gray-300 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
          [disabled]="page <= 1"
          aria-label="Previous page"
          (click)="pageChange.emit(page - 1)"
        >
          ←
        </button>
        <span class="text-gray-600">{{ page }} / {{ totalPages }}</span>
        <button
          class="px-2 py-1 rounded border border-gray-300 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
          [disabled]="page >= totalPages"
          aria-label="Next page"
          (click)="pageChange.emit(page + 1)"
        >
          →
        </button>
      </div>
    </div>
  `,
})
export class PaginationComponent {
  @Input() total = 0;
  @Input() page = 1;
  @Input() pageSize = 25;
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  readonly pageSizes = [10, 25, 50, 100];

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  get startItem(): number {
    return Math.min((this.page - 1) * this.pageSize + 1, this.total);
  }

  get endItem(): number {
    return Math.min(this.page * this.pageSize, this.total);
  }
}
