import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JobCost } from '../../../../core/api/api.types';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { MoneyPipe } from '../../../../shared/pipes/money.pipe';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';

interface JobRow extends JobCost {
  rowId: number;
}

@Component({
  selector: 'app-expensive-jobs-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, TableCellDirective, NgIf, RouterLink, MoneyPipe, DurationPipe],
  templateUrl: './expensive-jobs-table.component.html',
})
export class ExpensiveJobsTableComponent {
  /** Jobs of one currency, most expensive first. */
  @Input() set jobs(value: JobCost[] | null) {
    this.rows = (value ?? []).map((j, i) => ({ ...j, rowId: i }));
  }
  @Input() loading = false;

  rows: JobRow[] = [];

  readonly columns: TableColumn<JobRow>[] = [
    { field: 'name', header: 'Job' },
    { field: 'branch', header: 'Branch', cell: (r) => r.job?.branch ?? '—' },
    { field: 'runner', header: 'Runner' },
    { field: 'duration', header: 'Duration' },
    { field: 'cost', header: 'Cost' },
  ];

  runnerLink(id: number): string {
    return APP_PATHS.runner(id);
  }
}
