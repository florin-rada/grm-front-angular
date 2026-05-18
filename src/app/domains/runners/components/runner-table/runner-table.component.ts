import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { PaginationComponent } from '../../../../shared/ui/tables/pagination.component';
import { Runner } from '../../models/runner.model';

@Component({
  selector: 'app-runner-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, DataTableComponent, PaginationComponent],
  template: `
    <div>
      <app-data-table
        [columns]="columns"
        [data]="runners ?? []"
        [loading]="loading"
        idField="id"
        emptyMessage="No runners found"
        (rowClick)="runnerSelect.emit($any($event))"
        (sortChange)="sortChange.emit($event)"
      ></app-data-table>

      <app-pagination
        *ngIf="total > 0"
        [total]="total"
        [page]="page"
        [pageSize]="pageSize"
        (pageChange)="pageChange.emit($event)"
      ></app-pagination>
    </div>
  `,
})
export class RunnerTableComponent {
  @Input() runners: Runner[] | null = null;
  @Input() loading = false;
  @Input() total = 0;
  @Input() page = 1;
  @Input() pageSize = 10;
  @Output() runnerSelect = new EventEmitter<Runner>();
  @Output() pageChange = new EventEmitter<number>();
  @Output() sortChange = new EventEmitter<{ field: string; direction: 'asc' | 'desc' }>();

  readonly columns: TableColumn[] = [
    { field: 'name', header: 'Runner' },
    { field: 'status', header: 'Status' },
    { field: 'team', header: 'Team' },
    { field: 'costMtd', header: 'Cost MTD', sortable: true },
    { field: 'lastJobAt', header: 'Last Job' },
  ];

  readonly trackByField = 'id';
}
