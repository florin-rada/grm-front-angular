import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { JobCost, Money, Offender, TopOffenders } from '../../../../core/api/api.types';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { MoneyPipe } from '../../../../shared/pipes/money.pipe';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';
import { TabItem, TabsComponent } from '../../../../shared/ui/tabs/tabs.component';
import { OffenderTab } from '../../models/dashboard.model';

export interface OffenderRow {
  rowId: number;
  label: string;
  link: string | null;
  cost: Money | null;
  failureRate: string | null;
  jobs: string;
}

export const OFFENDER_TABS: TabItem[] = [
  { key: 'cost-runners', label: 'Costly runners' },
  { key: 'cost-projects', label: 'Costly projects' },
  { key: 'cost-jobs', label: 'Costly jobs' },
  { key: 'failing-runners', label: 'Failing runners' },
  { key: 'failing-projects', label: 'Failing projects' },
];

@Component({
  selector: 'app-top-offenders-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DataTableComponent, TableCellDirective, TabsComponent, MoneyPipe],
  templateUrl: './top-offenders-table.component.html',
})
export class TopOffendersTableComponent implements OnChanges {
  @Input() offenders: TopOffenders | null = null;
  @Input() tab: OffenderTab = 'cost-runners';
  @Input() currencies: string[] = [];
  @Input() currency: string | null = null;
  @Input() loading = false;
  @Output() tabChange = new EventEmitter<OffenderTab>();
  @Output() currencyChange = new EventEmitter<string>();

  readonly tabs = OFFENDER_TABS;
  rows: OffenderRow[] = [];
  columns: TableColumn<OffenderRow>[] = [];
  emptyMessage = '';

  get isCostTab(): boolean {
    return this.tab.startsWith('cost-');
  }


  ngOnChanges(): void {
    this.rows = this.buildRows();
    const second = this.isCostTab ? 'Cost' : 'Failure rate';
    this.columns = [
      {
        field: 'label',
        header:
          this.tab === 'cost-jobs' ? 'Job' : this.tab.endsWith('projects') ? 'Project' : 'Runner',
      },
      { field: this.isCostTab ? 'cost' : 'failureRate', header: second },
      { field: 'jobs', header: 'Jobs' },
    ];
    this.emptyMessage = this.isCostTab
      ? 'No priced work in this window.'
      : 'Nothing has enough finished jobs in this window.';
  }

  onTab(key: string): void {
    this.tabChange.emit(key as OffenderTab);
  }

  private buildRows(): OffenderRow[] {
    const o = this.offenders;
    const c = this.currency;
    switch (this.tab) {
      case 'cost-runners':
        return this.fromOffenders(
          c === null ? [] : (o?.by_cost?.runners?.[c] ?? []),
          true,
          'Runner',
        );
      case 'cost-projects':
        return this.fromOffenders(
          c === null ? [] : (o?.by_cost?.projects?.[c] ?? []),
          false,
          'Project',
        );
      case 'cost-jobs':
        return this.fromJobs(c === null ? [] : (o?.by_cost?.jobs?.[c] ?? []));
      case 'failing-runners':
        return this.fromOffenders(o?.by_failure_rate?.runners ?? [], true, 'Runner');
      case 'failing-projects':
        return this.fromOffenders(o?.by_failure_rate?.projects ?? [], false, 'Project');
    }
  }

  private fromOffenders(list: Offender[], runners: boolean, noun: string): OffenderRow[] {
    return list.map((x, i) => ({
      rowId: i,
      label: x.label || (x.id !== undefined ? `${noun} #${x.id}` : '—'),
      link: runners && x.id !== undefined ? APP_PATHS.runner(x.id) : null,
      cost: x.cost ?? null,
      failureRate: x.failure_rate === undefined ? null : `${(x.failure_rate * 100).toFixed(1)}%`,
      jobs: String(x.job_count ?? 0),
    }));
  }

  private fromJobs(list: JobCost[]): OffenderRow[] {
    return list.map((x, i) => ({
      rowId: i,
      label: x.job?.name || (x.job?.id !== undefined ? `Job #${x.job.id}` : '—'),
      link: x.job?.runner_id !== undefined ? APP_PATHS.runner(x.job.runner_id) : null,
      cost: x.cost ?? null,
      failureRate: null,
      jobs: '—',
    }));
  }
}
