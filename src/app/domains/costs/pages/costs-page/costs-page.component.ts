import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { ChartSeries } from '../../../../shared/models/chart.model';
import {
  AsyncData,
  asyncError,
  asyncLoading,
  asyncSuccess,
} from '../../../../shared/models/loading-state.model';
import { ExportService } from '../../../../shared/services/export.service';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { FilterBarComponent } from '../../../../shared/ui/filters/filter-bar.component';
import { PageSpinnerComponent } from '../../../../shared/ui/loaders/page-spinner.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { NotificationService } from '../../../../core/services/notification.service';
import { CostBreakdownTableComponent } from '../../components/cost-breakdown-table/cost-breakdown-table.component';
import { CostsFiltersComponent } from '../../components/costs-filters/costs-filters.component';
import { EfficiencyPanelComponent } from '../../components/efficiency-panel/efficiency-panel.component';
import { ExpensiveJobsTableComponent } from '../../components/expensive-jobs-table/expensive-jobs-table.component';
import { CostsTrendChartComponent } from '../../components/cost-trend-chart/cost-trend-chart.component';
import {
  CostBreakdown,
  CostFilter,
  EfficiencyMetric,
  ExpensiveJob,
} from '../../models/cost.model';
import { CostsService } from '../../services/costs.service';

@Component({
  selector: 'app-costs-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIf,
    PageContainerComponent,
    PageSpinnerComponent,
    ErrorStateComponent,
    ButtonComponent,
    CostsFiltersComponent,
    EfficiencyPanelComponent,
    CostsTrendChartComponent,
    CostBreakdownTableComponent,
    ExpensiveJobsTableComponent,
  ],
  templateUrl: './costs-page.component.html',
})
export class CostsPageComponent implements OnInit {
  private readonly costsService = inject(CostsService);
  private readonly exportService = inject(ExportService);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  breakdownData: AsyncData<CostBreakdown> = asyncLoading();
  trendData: AsyncData<ChartSeries[]> = asyncLoading();
  efficiencyData: AsyncData<EfficiencyMetric> = asyncLoading();
  expensiveJobsData: AsyncData<ExpensiveJob[]> = asyncLoading();

  currentFilter: CostFilter = {};

  readonly knownTeams = ['Platform', 'Frontend', 'Backend', 'Data'];

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.breakdownData = asyncLoading();
    this.trendData = asyncLoading();
    this.efficiencyData = asyncLoading();
    this.expensiveJobsData = asyncLoading();

    forkJoin({
      breakdown: this.costsService.getCostBreakdown(this.currentFilter),
      trend: this.costsService.getCostTrend(this.currentFilter.dateRange),
      efficiency: this.costsService.getEfficiencyMetrics(),
      expensiveJobs: this.costsService.getExpensiveJobs(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ breakdown, trend, efficiency, expensiveJobs }) => {
          this.breakdownData = asyncSuccess(breakdown);
          this.trendData = asyncSuccess(trend);
          this.efficiencyData = asyncSuccess(efficiency);
          this.expensiveJobsData = asyncSuccess(expensiveJobs);
        },
        error: (err: unknown) => {
          const message = err instanceof Error ? err.message : 'Failed to load cost data';
          this.breakdownData = asyncError(message);
          this.trendData = asyncError(message);
          this.efficiencyData = asyncError(message);
          this.expensiveJobsData = asyncError(message);
          this.notificationService.error(message);
        },
      });
  }

  onFilterChange(filter: CostFilter): void {
    this.currentFilter = filter;
    this.loadAll();
  }

  exportCosts(): void {
    const rows = (this.breakdownData.data?.byTeam ?? []) as unknown as Record<string, unknown>[];
    this.exportService.exportToCsv(rows, 'costs-by-team');
    this.notificationService.success('Export started');
  }
}
