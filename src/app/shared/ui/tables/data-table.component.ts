import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ContentChildren,
  EventEmitter,
  Input,
  Output,
  QueryList,
  TemplateRef,
} from '@angular/core';
import { EmptyStateComponent } from '../states/empty-state.component';
import { SkeletonBlockComponent } from '../loaders/skeleton-block.component';
import { TableCellDirective } from './table-cell.directive';

export interface TableColumn<T = unknown> {
  field: string;
  header: string;
  width?: string;
  cell?: (row: T) => string;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, EmptyStateComponent, SkeletonBlockComponent],
  template: `
    <div class="overflow-x-auto rounded-lg border border-gray-200">
      <table class="w-full text-sm text-left">
        @if (caption) {
          <caption class="sr-only">
            {{
              caption
            }}
          </caption>
        }
        <thead class="bg-gray-50 text-gray-600 uppercase text-xs">
          <tr>
            @for (col of columns; track col.field) {
              <th scope="col" [style.width]="col.width" class="px-4 py-3 font-medium">
                {{ col.header }}
              </th>
            }
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 bg-white">
          @if (loading) {
            @for (i of skeletonRows; track $index) {
              <tr class="animate-pulse">
                @for (col of columns; track col.field) {
                  <td class="px-4 py-3">
                    <app-skeleton-block height="1rem"></app-skeleton-block>
                  </td>
                }
              </tr>
            }
          }

          @if (!loading && data.length === 0) {
            <tr>
              <td [colSpan]="columns.length" class="px-4 py-8">
                <app-empty-state [message]="emptyMessage"></app-empty-state>
              </td>
            </tr>
          }

          @for (row of data; track trackRow(row)) {
            <tr
              class="hover:bg-gray-50 transition-colors"
              [class.cursor-pointer]="rowClickable"
              [attr.tabindex]="rowClickable ? 0 : null"
              (click)="onRow(row)"
              (keydown.enter)="onRowKey($event, row)"
            >
              @for (col of columns; track col.field) {
                <td class="px-4 py-3 text-gray-700">
                  @if (templateFor(col.field); as tpl) {
                    <ng-container
                      *ngTemplateOutlet="tpl; context: { $implicit: row }"
                    ></ng-container>
                  } @else {
                    {{ cellText(row, col) }}
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class DataTableComponent {
  @Input() columns: TableColumn<any>[] = []; // eslint-disable-line @typescript-eslint/no-explicit-any
  @Input() data: unknown[] = [];
  @Input() loading = false;
  @Input() idField = 'id';
  @Input() emptyMessage = 'No data available';
  @Input() rowClickable = true;
  @Input() caption = '';
  @Output() rowClick = new EventEmitter<unknown>();

  @ContentChildren(TableCellDirective) cellTemplates?: QueryList<TableCellDirective>;

  readonly skeletonRows = Array(5).fill(0);

  trackRow = (item: unknown): unknown => (item as Record<string, unknown>)[this.idField];

  templateFor(field: string): TemplateRef<{ $implicit: unknown }> | null {
    return this.cellTemplates?.find((t) => t.field === field)?.template ?? null;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- column row type is erased at the template boundary
  cellText(row: unknown, col: TableColumn<any>): unknown {
    if (col.cell) return col.cell(row);
    return (row as Record<string, unknown>)[col.field];
  }

  onRowKey(event: Event, row: unknown): void {
    if (event.target !== event.currentTarget) return;
    this.onRow(row);
  }

  onRow(row: unknown): void {
    if (this.rowClickable) this.rowClick.emit(row);
  }
}
