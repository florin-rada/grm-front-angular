import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Page, Pipeline } from '../../../../core/api/api.types';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import { StatusBadgeComponent } from '../../../../shared/ui/badges/status-badge.component';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { PaginationComponent } from '../../../../shared/ui/tables/pagination.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';
import { PipelineSearch } from '../../models/runner.model';

@Component({
  selector: 'app-pipelines-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIf,
    FormsModule,
    DataTableComponent,
    TableCellDirective,
    PaginationComponent,
    StatusBadgeComponent,
    RelativeTimePipe,
  ],
  templateUrl: './pipelines-table.component.html',
})
export class PipelinesTableComponent {
  @Input() set pipelines(value: Page<Pipeline> | null) {
    this.rows = value?.items ?? [];
    this.total = value?.total ?? 0;
  }
  @Input() page = 1;
  @Input() pageSize = 25;
  @Input() loading = false;

  @Output() searchChange = new EventEmitter<PipelineSearch>();
  @Output() pipelineSelect = new EventEmitter<number>();
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  rows: Pipeline[] = [];
  total = 0;
  status = '';
  ref = '';

  readonly columns: TableColumn<Pipeline>[] = [
    { field: 'iid', header: 'Pipeline', cell: (p) => `#${p.iid ?? p.gitlab_pipeline_id ?? p.id}` },
    { field: 'status', header: 'Status' },
    { field: 'ref', header: 'Ref', cell: (p) => p.ref || '—' },
    { field: 'created_at', header: 'Created' },
  ];

  submit(): void {
    const q: PipelineSearch = {};
    if (this.status.trim()) q.status = this.status.trim();
    if (this.ref.trim()) q.ref = this.ref.trim();
    this.searchChange.emit(q);
  }

  onRow(row: unknown): void {
    const id = (row as Pipeline).id;
    if (id !== undefined) this.pipelineSelect.emit(id);
  }
}
