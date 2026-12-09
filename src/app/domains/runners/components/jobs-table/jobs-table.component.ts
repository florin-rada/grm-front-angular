import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { Job, Page } from '../../../../core/api/api.types';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import { StatusBadgeComponent } from '../../../../shared/ui/badges/status-badge.component';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { PaginationComponent } from '../../../../shared/ui/tables/pagination.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';

@Component({
  selector: 'app-jobs-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIf,
    DataTableComponent,
    TableCellDirective,
    PaginationComponent,
    StatusBadgeComponent,
    DurationPipe,
    RelativeTimePipe,
  ],
  templateUrl: './jobs-table.component.html',
})
export class JobsTableComponent {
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
    { field: 'stage', header: 'Stage', cell: (j) => j.stage || '—' },
    { field: 'status', header: 'Status' },
    { field: 'branch', header: 'Branch', cell: (j) => j.branch || '—' },
    { field: 'created_at', header: 'Created' },
    { field: 'duration', header: 'Duration' },
    { field: 'queued_duration', header: 'Queued' },
    { field: 'link', header: 'GitLab' },
  ];
}
