import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Breakdown } from '../../../../core/api/api.types';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';

interface BreakdownRow extends Breakdown {
  rowId: number;
}

/** Per-runner breakdown for a team or project report. */
@Component({
  selector: 'app-breakdown-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, RouterLink, DataTableComponent, TableCellDirective, DurationPipe],
  templateUrl: './breakdown-table.component.html',
})
export class BreakdownTableComponent {
  @Input() set rows(value: Breakdown[] | null) {
    this.items = (value ?? []).map((b, i) => ({ ...b, rowId: i }));
  }
  @Input() loading = false;

  items: BreakdownRow[] = [];

  readonly columns: TableColumn<BreakdownRow>[] = [
    { field: 'label', header: 'Runner' },
    { field: 'job_count', header: 'Jobs', cell: (r) => String(r.stats?.job_count ?? 0) },
    { field: 'failure_rate', header: 'Failure rate', cell: (r) => `${Math.round((r.stats?.failure_rate ?? 0) * 1000) / 10}%` },
    { field: 'avg_duration', header: 'Avg duration' },
    { field: 'duration', header: 'Total duration' },
  ];

  runnerLink(id: number): string {
    return APP_PATHS.runner(id);
  }
}
