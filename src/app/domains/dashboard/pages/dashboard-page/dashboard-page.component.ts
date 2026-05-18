import { NgIf, NgFor } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { PageSpinnerComponent } from '../../../../shared/ui/loaders/page-spinner.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { InsightsFeedComponent } from '../../../insights/components/insights-feed/insights-feed.component';
import { KpiRowComponent } from '../../components/kpi-row/kpi-row.component';
import { CostTrendChartComponent } from '../../components/cost-trend-chart/cost-trend-chart.component';
import { TopOffendersTableComponent } from '../../components/top-offenders-table/top-offenders-table.component';
import { CostDistributionChartComponent } from '../../components/cost-distribution-chart/cost-distribution-chart.component';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardData } from '../../models/dashboard.model';
import {
  AsyncData,
  asyncIdle,
  asyncLoading,
  asyncSuccess,
  asyncError,
} from '../../../../shared/models/loading-state.model';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIf,
    PageContainerComponent,
    PageSpinnerComponent,
    ErrorStateComponent,
    KpiRowComponent,
    CostTrendChartComponent,
    TopOffendersTableComponent,
    CostDistributionChartComponent,
    InsightsFeedComponent,
  ],
  templateUrl: './dashboard-page.component.html',
})
export class DashboardPageComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  dashboardData: AsyncData<DashboardData> = asyncIdle();

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.dashboardData = asyncLoading();
    this.dashboardService.getDashboardData().subscribe({
      next: (data) => {
        this.dashboardData = asyncSuccess(data);
      },
      error: (err: unknown) => {
        const message = err instanceof Error ? err.message : 'Failed to load dashboard data';
        this.dashboardData = asyncError(message);
      },
    });
  }
}
