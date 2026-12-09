import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CostGroupBy, CostReportGroup } from '../../../../core/api/api.types';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { MoneyPipe } from '../../../../shared/pipes/money.pipe';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';

interface BreakdownRow extends CostReportGroup {
  rowId: number;
}

@Component({
  selector: 'app-cost-breakdown-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, TableCellDirective, MoneyPipe, DurationPipe],
  templateUrl: './cost-breakdown-table.component.html',
})
export class CostBreakdownTableComponent {
  @Input() set groups(value: CostReportGroup[] | null) {
    this.rows = (value ?? []).map((g, i) => ({ ...g, rowId: i }));
  }
  @Input() groupBy: CostGroupBy = 'team';
  @Input() loading = false;

  rows: BreakdownRow[] = [];

  readonly columns: TableColumn<BreakdownRow>[] = [
    { field: 'label', header: 'Name', cell: (r) => r.label || r.key || 'Total' },
    { field: 'costs', header: 'Cost' },
    { field: 'job_count', header: 'Jobs', cell: (r) => String(r.job_count ?? 0) },
    { field: 'duration_seconds', header: 'Duration' },
    { field: 'unpriced_jobs', header: 'Unpriced', cell: (r) => String(r.unpriced_jobs ?? 0) },
  ];

  get title(): string {
    return this.groupBy === 'none' ? 'Cost Breakdown' : `Cost Breakdown by ${this.groupBy}`;
  }
}
