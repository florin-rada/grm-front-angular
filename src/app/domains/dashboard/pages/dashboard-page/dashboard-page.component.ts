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
  template: `
    <app-page-container pageTitle="Dashboard">
      <app-page-spinner *ngIf="dashboardData.state === 'loading'"></app-page-spinner>
      <app-error-state
        *ngIf="dashboardData.state === 'error'"
        [message]="dashboardData.error ?? ''"
        (retry)="loadData()"
      ></app-error-state>
      <ng-container *ngIf="dashboardData.state === 'success'">
        <app-kpi-row [kpis]="dashboardData.data!.kpis"></app-kpi-row>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          <app-cost-trend-chart [data]="dashboardData.data!.costTrend"></app-cost-trend-chart>
          <app-cost-distribution-chart [data]="dashboardData.data!.costByTeam"></app-cost-distribution-chart>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          <app-top-offenders-table [offenders]="dashboardData.data!.topOffenders"></app-top-offenders-table>
          <app-insights-feed [insights]="dashboardData.data!.insights"></app-insights-feed>
        </div>
      </ng-container>
    </app-page-container>
  `,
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
