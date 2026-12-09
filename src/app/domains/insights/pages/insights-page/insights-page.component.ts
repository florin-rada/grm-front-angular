import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, switchMap } from 'rxjs';
import { ApiError } from '../../../../core/api/api-error';
import { DEFAULT_PAGE, Page, PageRequest } from '../../../../core/api/api.types';
import { NotificationService } from '../../../../core/services/notification.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { AsyncData, asyncIdle, asyncSuccess } from '../../../../shared/models/loading-state.model';
import { FilterOption } from '../../../../shared/models/filter.model';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { PaginationComponent } from '../../../../shared/ui/tables/pagination.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { toAsyncData } from '../../../../shared/utils/async-state';
import { InsightsFeedComponent } from '../../components/insights-feed/insights-feed.component';
import { InsightsFiltersComponent } from '../../components/insights-filters/insights-filters.component';
import { InsightQuery, InsightView } from '../../models/insight-view.model';
import { InsightsService } from '../../services/insights.service';

@Component({
  selector: 'app-insights-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIf,
    PageContainerComponent,
    ErrorStateComponent,
    InsightsFeedComponent,
    InsightsFiltersComponent,
    PaginationComponent,
  ],
  templateUrl: './insights-page.component.html',
})
export class InsightsPageComponent {
  private readonly insightsService: InsightsService;
  private readonly notification: NotificationService;
  private readonly permission: PermissionService;
  private readonly reload$ = new Subject<void>();

  readonly query = signal<InsightQuery>({ status: 'open', types: [], severities: [], runner_ids: [] });
  readonly paging = signal<PageRequest>({ ...DEFAULT_PAGE });
  readonly data = signal<AsyncData<Page<InsightView>>>(asyncIdle());
  readonly runners = signal<FilterOption[]>([]);
  readonly resolvingId = signal<number | null>(null);

  constructor(
    insightsService: InsightsService,
    notification: NotificationService,
    permission: PermissionService,
    filterOptions: FilterOptionsService,
  ) {
    this.insightsService = insightsService;
    this.notification = notification;
    this.permission = permission;

    this.reload$
      .pipe(
        switchMap(() => toAsyncData(this.insightsService.list(this.query(), this.paging()))),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.data.set(d));

    filterOptions
      .runners()
      .pipe(
        catchError(() => of([] as FilterOption[])),
        takeUntilDestroyed(),
      )
      .subscribe((r) => this.runners.set(r));

    this.load();
  }

  get canResolve(): boolean {
    return this.permission.isAdminOfAnyTeam();
  }

  get emptyMessage(): string {
    return this.query().status === 'open'
      ? 'No open insights. Your runners look healthy.'
      : 'No insights match these filters.';
  }

  load(): void {
    this.reload$.next();
  }

  onQueryChange(q: InsightQuery): void {
    this.query.set(q);
    this.paging.update((p) => ({ ...p, page: 1 }));
    this.load();
  }

  onPageChange(page: number): void {
    this.paging.update((p) => ({ ...p, page }));
    this.load();
  }

  onPageSizeChange(perPage: number): void {
    this.paging.set({ page: 1, per_page: perPage });
    this.load();
  }

  onResolve(id: number): void {
    this.resolvingId.set(id);
    this.insightsService.resolve(id).subscribe({
      next: (resolved) => {
        this.resolvingId.set(null);
        this.applyResolved(id, resolved);
        this.notification.success('Insight resolved.');
      },
      error: (err: unknown) => {
        this.resolvingId.set(null);
        if (err instanceof ApiError && err.status === 409) {
          this.notification.info('Already resolved.');
          this.load();
        } else if (err instanceof ApiError && err.status === 403) {
          // The error interceptor does not toast 403.
          this.notification.error(err.message);
        }
      },
    });
  }

  private applyResolved(id: number, resolved: InsightView): void {
    const current = this.data();
    const page = current.data;
    if (!page) return;
    if (this.query().status === 'open') {
      const items = page.items.filter((v) => v.insight.id !== id);
      this.data.set(asyncSuccess({ ...page, items, total: Math.max(0, page.total - 1) }));
      if (items.length === 0 && page.total - 1 > 0) {
        if (this.paging().page > 1) this.paging.update((p) => ({ ...p, page: p.page - 1 }));
        this.load();
      }
    } else {
      const items = page.items.map((v) => (v.insight.id === id ? resolved : v));
      this.data.set(asyncSuccess({ ...page, items }));
    }
  }
}
