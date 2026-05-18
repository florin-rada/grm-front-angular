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
  template: `
    <app-page-container pageTitle="Cost Intelligence">
      <!-- Actions bar -->
      <div class="flex items-center justify-between mb-4">
        <app-costs-filters
          [teams]="knownTeams"
          (filterChange)="onFilterChange($event)"
          class="flex-1"
        ></app-costs-filters>

        <app-button
          variant="secondary"
          size="sm"
          class="ml-4 shrink-0"
          (click)="exportCosts()"
        >
          Export CSV
        </app-button>
      </div>

      <!-- Efficiency KPIs -->
      <div class="mb-6">
        <app-error-state
          *ngIf="efficiencyData.state === 'error'"
          [message]="efficiencyData.error ?? 'Failed to load efficiency metrics'"
          (retry)="loadAll()"
        ></app-error-state>

        <app-efficiency-panel
          *ngIf="efficiencyData.state !== 'error'"
          [metrics]="efficiencyData.data"
          [loading]="efficiencyData.state === 'loading'"
        ></app-efficiency-panel>
      </div>

      <!-- Cost Trend -->
      <div class="mb-6">
        <app-error-state
          *ngIf="trendData.state === 'error'"
          [message]="trendData.error ?? 'Failed to load cost trend'"
          (retry)="loadAll()"
        ></app-error-state>

        <app-costs-trend-chart
          *ngIf="trendData.state !== 'error'"
          [data]="trendData.data"
          [loading]="trendData.state === 'loading'"
        ></app-costs-trend-chart>
      </div>

      <!-- Cost Breakdown -->
      <div class="mb-6">
        <app-error-state
          *ngIf="breakdownData.state === 'error'"
          [message]="breakdownData.error ?? 'Failed to load cost breakdown'"
          (retry)="loadAll()"
        ></app-error-state>

        <app-cost-breakdown-table
          *ngIf="breakdownData.state !== 'error'"
          [breakdown]="breakdownData.data"
          [groupBy]="currentFilter.groupBy ?? 'team'"
          [loading]="breakdownData.state === 'loading'"
        ></app-cost-breakdown-table>
      </div>

      <!-- Expensive Jobs -->
      <div class="mb-6">
        <app-error-state
          *ngIf="expensiveJobsData.state === 'error'"
          [message]="expensiveJobsData.error ?? 'Failed to load expensive jobs'"
          (retry)="loadAll()"
        ></app-error-state>

        <app-expensive-jobs-table
          *ngIf="expensiveJobsData.state !== 'error'"
          [jobs]="expensiveJobsData.data"
          [loading]="expensiveJobsData.state === 'loading'"
        ></app-expensive-jobs-table>
      </div>
    </app-page-container>
  `,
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
