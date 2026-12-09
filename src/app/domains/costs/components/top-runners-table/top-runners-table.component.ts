import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RunnerCost } from '../../../../core/api/api.types';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { MoneyPipe } from '../../../../shared/pipes/money.pipe';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';

interface RunnerRow extends RunnerCost {
  rowId: number;
}

@Component({
  selector: 'app-top-runners-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, TableCellDirective, NgIf, RouterLink, MoneyPipe],
  templateUrl: './top-runners-table.component.html',
})
export class TopRunnersTableComponent {
  /** Runners of one currency, most expensive first. */
  @Input() set runners(value: RunnerCost[] | null) {
    this.rows = (value ?? []).map((r, i) => ({ ...r, rowId: i }));
  }
  @Input() loading = false;

  rows: RunnerRow[] = [];

  readonly columns: TableColumn<RunnerRow>[] = [
    { field: 'description', header: 'Runner' },
    { field: 'cost', header: 'Cost' },
    { field: 'job_count', header: 'Jobs', cell: (r) => String(r.job_count ?? 0) },
  ];

  runnerLink(id: number): string {
    return APP_PATHS.runner(id);
  }
}
