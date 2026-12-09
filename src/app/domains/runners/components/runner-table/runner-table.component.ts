import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
} from '@angular/core';
import { RunnerView } from '../../../../core/api/api.types';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import { StatusBadgeComponent } from '../../../../shared/ui/badges/status-badge.component';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { PaginationComponent } from '../../../../shared/ui/tables/pagination.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';
import { RunnerStateService } from '../../services/runner-state.service';

@Component({
  selector: 'app-runner-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DataTableComponent,
    TableCellDirective,
    PaginationComponent,
    StatusBadgeComponent,
    RelativeTimePipe,
  ],
  templateUrl: './runner-table.component.html',
})
export class RunnerTableComponent {
  readonly state = inject(RunnerStateService);

  @Input() runners: RunnerView[] = [];
  @Input() loading = false;
  @Input() total = 0;
  @Input() page = 1;
  @Input() pageSize = 25;
  @Input() emptyMessage = 'No runners found';
  @Output() runnerSelect = new EventEmitter<RunnerView>();
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  readonly columns: TableColumn<RunnerView>[] = [
    { field: 'name', header: 'Runner', cell: (r) => this.state.displayName(r) },
    { field: 'status', header: 'Status' },
    { field: 'runner_type', header: 'Type', cell: (r) => r.runner_type ?? '—' },
    {
      field: 'teams',
      header: 'Teams',
      cell: (r) => (r.teams ?? []).map((t) => t.name).join(', ') || '—',
    },
    { field: 'tags', header: 'Tags', cell: (r) => (r.tags ?? []).join(', ') || '—' },
    { field: 'contacted_at', header: 'Last contact' },
    { field: 'sync_active', header: 'Sync', cell: (r) => (r.sync_active ? 'Yes' : 'No') },
  ];

  asRunner(row: unknown): RunnerView {
    return row as RunnerView;
  }
}
