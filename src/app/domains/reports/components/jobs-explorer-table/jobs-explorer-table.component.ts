import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Job, Page } from '../../../../core/api/api.types';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { StatusBadgeComponent } from '../../../../shared/ui/badges/status-badge.component';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { PaginationComponent } from '../../../../shared/ui/tables/pagination.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';

/** Server-paginated job table. Paging is requested through the outputs. */
@Component({
  selector: 'app-jobs-explorer-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIf,
    RouterLink,
    DataTableComponent,
    TableCellDirective,
    PaginationComponent,
    StatusBadgeComponent,
    DurationPipe,
  ],
  templateUrl: './jobs-explorer-table.component.html',
})
export class JobsExplorerTableComponent {
  @Input() set jobs(value: Page<Job> | null) {
    this.rows = value?.items ?? [];
    this.total = value?.total ?? 0;
  }
  @Input() page = 1;
  @Input() pageSize = 25;
  @Input() loading = false;

  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  rows: Job[] = [];
  total = 0;

  readonly columns: TableColumn<Job>[] = [
    { field: 'name', header: 'Job' },
    { field: 'status', header: 'Status' },
    { field: 'branch', header: 'Branch', cell: (j) => j.branch || '—' },
    { field: 'runner', header: 'Runner' },
    { field: 'started_at', header: 'Started', cell: (j) => (j.started_at ? j.started_at.replace('T', ' ').slice(0, 16) : '—') },
    { field: 'duration', header: 'Duration' },
    { field: 'queued_duration', header: 'Queued' },
  ];

  runnerLink(id: number): string {
    return APP_PATHS.runner(id);
  }
}
