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
import {
  AsyncData,
  asyncIdle,
  asyncLoading,
  asyncSuccess,
  asyncError,
} from '../../../../shared/models/loading-state.model';
import { PaginatedResponse } from '../../../../shared/models/pagination.model';
import { PaginationParams } from '../../../../shared/models/pagination.model';
import { NotificationService } from '../../../../core/services/notification.service';
import { RunnersService } from '../../services/runners.service';
import { RunnerInsightsService } from '../../services/runner-insights.service';
import { Runner, RunnerFilter } from '../../models/runner.model';
import { Insight } from '../../../insights/models/insight.model';
import { RunnerFiltersComponent } from '../../components/runner-filters/runner-filters.component';
import { RunnerTableComponent } from '../../components/runner-table/runner-table.component';
import { RunnerDrawerComponent } from '../../components/runner-drawer/runner-drawer.component';
import { Subject } from 'rxjs';
import { switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-runners-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIf,
    PageContainerComponent,
    PageSpinnerComponent,
    ErrorStateComponent,
    RunnerFiltersComponent,
    RunnerTableComponent,
    RunnerDrawerComponent,
  ],
  template: `
    <app-page-container pageTitle="Runners">
      <div class="space-y-4">
        <app-runner-filters
          [teams]="teamNames"
          (filterChange)="onFilterChange($event)"
        ></app-runner-filters>

        <app-page-spinner *ngIf="runnersData.state === 'loading'"></app-page-spinner>

        <app-error-state
          *ngIf="runnersData.state === 'error'"
          [message]="runnersData.error ?? 'Failed to load runners'"
          (retry)="loadRunners()"
        ></app-error-state>

        <app-runner-table
          *ngIf="runnersData.state !== 'error'"
          [runners]="runnersData.data?.items ?? []"
          [loading]="isLoadingRunners"
          [total]="runnersData.data?.total ?? 0"
          [page]="pagination.page"
          [pageSize]="pagination.pageSize"
          (runnerSelect)="onRunnerSelect($event)"
          (pageChange)="onPageChange($event)"
          (sortChange)="onSortChange($event)"
        ></app-runner-table>
      </div>
    </app-page-container>

    <app-runner-drawer
      [runner]="selectedRunner"
      [open]="drawerOpen"
      [insights]="runnerInsights.data"
      [insightsLoading]="runnerInsights.state === 'loading'"
      (closed)="drawerOpen = false"
      (pause)="onPause($event)"
      (unpause)="onUnpause($event)"
      (tagsUpdated)="onTagsUpdated($event)"
    ></app-runner-drawer>
  `,
})
export class RunnersPageComponent implements OnInit {
  private readonly runnersService = inject(RunnersService);
  private readonly runnerInsightsService = inject(RunnerInsightsService);
  private readonly notificationService = inject(NotificationService);

  runnersData: AsyncData<PaginatedResponse<Runner>> = asyncIdle();
  get isLoadingRunners(): boolean { return this.runnersData.state === 'loading'; }
  selectedRunner: Runner | null = null;
  runnerInsights: AsyncData<Insight[]> = asyncIdle();
  drawerOpen = false;
  currentFilter: RunnerFilter = {};
  pagination: PaginationParams = { page: 1, pageSize: 10 };
  teamNames: string[] = ['Platform', 'Frontend', 'Backend', 'Data', 'Security'];

  private readonly destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.loadRunners();
  }

  loadRunners(): void {
    this.runnersData = asyncLoading();
    this.runnersService.getRunners(this.currentFilter, this.pagination).subscribe({
      next: (data) => {
        this.runnersData = asyncSuccess(data);
      },
      error: (err) => {
        this.runnersData = asyncError(err?.message ?? 'Failed to load runners');
        this.notificationService.error('Failed to load runners');
      },
    });
  }

  onFilterChange(filter: RunnerFilter): void {
    this.currentFilter = filter;
    this.pagination = { ...this.pagination, page: 1 };
    this.loadRunners();
  }

  onRunnerSelect(runner: Runner): void {
    this.selectedRunner = runner;
    this.drawerOpen = true;
    this.runnerInsights = asyncLoading();
    this.runnerInsightsService.getRunnerInsights(runner.id).subscribe({
      next: (insights) => {
        this.runnerInsights = asyncSuccess(insights);
      },
      error: () => {
        this.runnerInsights = asyncError('Failed to load insights');
      },
    });
  }

  onPageChange(page: number): void {
    this.pagination = { ...this.pagination, page };
    this.loadRunners();
  }

  onSortChange(_sort: { field: string; direction: 'asc' | 'desc' }): void {
    // Sort handled server-side in a real API; reload for consistency
    this.loadRunners();
  }

  onPause(id: string): void {
    this.runnersService.pauseRunner(id).subscribe({
      next: () => {
        this.notificationService.success('Runner paused');
        if (this.selectedRunner?.id === id) {
          this.selectedRunner = { ...this.selectedRunner, status: 'paused' };
        }
        this.loadRunners();
      },
      error: () => this.notificationService.error('Failed to pause runner'),
    });
  }

  onUnpause(id: string): void {
    this.runnersService.unpauseRunner(id).subscribe({
      next: () => {
        this.notificationService.success('Runner unpaused');
        if (this.selectedRunner?.id === id) {
          this.selectedRunner = { ...this.selectedRunner, status: 'active' };
        }
        this.loadRunners();
      },
      error: () => this.notificationService.error('Failed to unpause runner'),
    });
  }

  onTagsUpdated(event: { id: string; tags: string[] }): void {
    this.runnersService.updateTags(event.id, event.tags).subscribe({
      next: () => {
        this.notificationService.success('Tags updated');
        if (this.selectedRunner?.id === event.id) {
          this.selectedRunner = { ...this.selectedRunner, tags: event.tags };
        }
        this.loadRunners();
      },
      error: () => this.notificationService.error('Failed to update tags'),
    });
  }
}
