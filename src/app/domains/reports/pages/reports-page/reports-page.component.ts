import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { PageSpinnerComponent } from '../../../../shared/ui/loaders/page-spinner.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import {
  AsyncData,
  asyncIdle,
  asyncLoading,
  asyncSuccess,
  asyncError,
} from '../../../../shared/models/loading-state.model';
import { ExportService } from '../../../../shared/services/export.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  CorrelationPoint,
  DurationBucket,
  ReportFilter,
  ReportSummary,
  StatusBreakdown,
} from '../../models/report.model';
import { ReportsService } from '../../services/reports.service';
import { ReportsFiltersComponent } from '../../components/reports-filters/reports-filters.component';
import { ReportsSummaryComponent } from '../../components/reports-summary/reports-summary.component';
import { StatusBreakdownChartComponent } from '../../components/status-breakdown-chart/status-breakdown-chart.component';
import { DurationHistogramComponent } from '../../components/duration-histogram/duration-histogram.component';
import { CorrelationChartComponent } from '../../components/correlation-chart/correlation-chart.component';

@Component({
  selector: 'app-reports-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIf,
    PageContainerComponent,
    PageSpinnerComponent,
    ErrorStateComponent,
    ButtonComponent,
    ReportsFiltersComponent,
    ReportsSummaryComponent,
    StatusBreakdownChartComponent,
    DurationHistogramComponent,
    CorrelationChartComponent,
  ],
  template: `
    <app-page-container pageTitle="Reports">
      <!-- Filters -->
      <div class="mb-6">
        <app-reports-filters
          [teams]="['team-alpha', 'team-beta', 'team-gamma']"
          [projects]="['project-a', 'project-b']"
          (filterChange)="onFilterChange($event)"
        ></app-reports-filters>
      </div>

      <!-- Export button -->
      <div class="flex justify-end mb-4">
        <app-button variant="secondary" size="sm" (click)="exportReport()">
          Export CSV
        </app-button>
      </div>

      <!-- Summary KPIs -->
      <div class="mb-6">
        <app-reports-summary
          [summary]="summaryData.data"
          [loading]="summaryData.state === 'loading'"
        ></app-reports-summary>
        <app-error-state
          *ngIf="summaryData.state === 'error'"
          [message]="summaryData.error ?? 'Failed to load summary'"
          (retry)="loadAll()"
        ></app-error-state>
      </div>

      <!-- Charts grid -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Status Breakdown -->
        <div>
          <app-status-breakdown-chart
            [data]="statusData.data"
            [loading]="statusData.state === 'loading'"
          ></app-status-breakdown-chart>
          <app-error-state
            *ngIf="statusData.state === 'error'"
            [message]="statusData.error ?? 'Failed to load status breakdown'"
            (retry)="loadAll()"
          ></app-error-state>
        </div>

        <!-- Duration Histogram -->
        <div>
          <app-duration-histogram
            [data]="histogramData.data"
            [loading]="histogramData.state === 'loading'"
          ></app-duration-histogram>
          <app-error-state
            *ngIf="histogramData.state === 'error'"
            [message]="histogramData.error ?? 'Failed to load duration histogram'"
            (retry)="loadAll()"
          ></app-error-state>
        </div>

        <!-- Correlation Chart -->
        <div class="lg:col-span-2">
          <app-correlation-chart
            [data]="correlationData.data"
            [loading]="correlationData.state === 'loading'"
          ></app-correlation-chart>
          <app-error-state
            *ngIf="correlationData.state === 'error'"
            [message]="correlationData.error ?? 'Failed to load correlation data'"
            (retry)="loadAll()"
          ></app-error-state>
        </div>
      </div>
    </app-page-container>
  `,
})
export class ReportsPageComponent implements OnInit {
  private readonly reportsService = inject(ReportsService);
  private readonly exportService = inject(ExportService);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  summaryData: AsyncData<ReportSummary> = asyncIdle();
  statusData: AsyncData<StatusBreakdown[]> = asyncIdle();
  histogramData: AsyncData<DurationBucket[]> = asyncIdle();
  correlationData: AsyncData<CorrelationPoint[]> = asyncIdle();

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.summaryData = asyncLoading();
    this.statusData = asyncLoading();
    this.histogramData = asyncLoading();
    this.correlationData = asyncLoading();

    forkJoin({
      summary: this.reportsService.getReportSummary(),
      status: this.reportsService.getStatusBreakdown(),
      histogram: this.reportsService.getDurationHistogram(),
      correlation: this.reportsService.getCorrelationData(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ summary, status, histogram, correlation }) => {
          this.summaryData = asyncSuccess(summary);
          this.statusData = asyncSuccess(status);
          this.histogramData = asyncSuccess(histogram);
          this.correlationData = asyncSuccess(correlation);
        },
        error: (err: unknown) => {
          const msg = err instanceof Error ? err.message : 'Failed to load reports';
          this.summaryData = asyncError(msg);
          this.statusData = asyncError(msg);
          this.histogramData = asyncError(msg);
          this.correlationData = asyncError(msg);
          this.notificationService.error(msg);
        },
      });
  }

  onFilterChange(_filter: ReportFilter): void {
    this.loadAll();
  }

  exportReport(): void {
    if (!this.statusData.data) {
      this.notificationService.warn('No data available to export');
      return;
    }
    this.exportService.exportToCsv(
      this.statusData.data.map((d) => ({
        status: d.status,
        count: d.count,
        percent: d.percent,
      })),
      'report-status-breakdown',
    );
    this.notificationService.success('Report exported');
  }
}
