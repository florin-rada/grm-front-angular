import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { PageSpinnerComponent } from '../../../../shared/ui/loaders/page-spinner.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  AsyncData,
  asyncError,
  asyncIdle,
  asyncLoading,
  asyncSuccess,
} from '../../../../shared/models/loading-state.model';
import { Insight, InsightFilter } from '../../models/insight.model';
import { InsightsService } from '../../services/insights.service';
import { InsightsFeedComponent } from '../../components/insights-feed/insights-feed.component';
import { InsightsFiltersComponent } from '../../components/insights-filters/insights-filters.component';

@Component({
  selector: 'app-insights-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIf,
    PageContainerComponent,
    PageSpinnerComponent,
    ErrorStateComponent,
    InsightsFeedComponent,
    InsightsFiltersComponent,
  ],
  template: `
    <app-page-container pageTitle="Insights">
      <div class="mb-4">
        <app-insights-filters
          [activeFilter]="currentFilter"
          (filterChange)="onFilterChange($event)"
        ></app-insights-filters>
      </div>

      <app-page-spinner *ngIf="insightsData.state === 'loading'"></app-page-spinner>

      <app-error-state
        *ngIf="insightsData.state === 'error'"
        [message]="insightsData.error ?? 'Failed to load insights'"
        (retry)="loadInsights()"
      ></app-error-state>

      <app-insights-feed
        *ngIf="insightsData.state === 'success'"
        [insights]="insightsData.data"
        (dismissed)="onDismiss($event)"
      ></app-insights-feed>
    </app-page-container>
  `,
})
export class InsightsPageComponent implements OnInit {
  private readonly insightsService = inject(InsightsService);
  private readonly notificationService = inject(NotificationService);
  private readonly destroy$ = takeUntilDestroyed();

  insightsData: AsyncData<Insight[]> = asyncIdle();
  currentFilter: InsightFilter = {};

  ngOnInit(): void {
    this.loadInsights();
  }

  loadInsights(): void {
    this.insightsData = asyncLoading();
    this.insightsService.getInsights(this.currentFilter).subscribe({
      next: (insights) => (this.insightsData = asyncSuccess(insights)),
      error: (e: Error) => (this.insightsData = asyncError(e.message)),
    });
  }

  onFilterChange(filter: InsightFilter): void {
    this.currentFilter = filter;
    this.loadInsights();
  }

  onDismiss(id: string): void {
    this.insightsService.dismissInsight(id).subscribe({
      next: () => {
        if (this.insightsData.data) {
          this.insightsData = asyncSuccess(
            this.insightsData.data.filter((i) => i.id !== id),
          );
        }
        this.notificationService.info('Insight dismissed');
      },
    });
  }
}
