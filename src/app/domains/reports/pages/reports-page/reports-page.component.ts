import {
  ChangeDetectionStrategy,
  Component,
  WritableSignal,
  computed,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import {
  BehaviorSubject,
  Observable,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  share,
  switchMap,
} from 'rxjs';
import { errorMessage, needsLocalToast } from '../../../../core/api/api-error';
import { Breakdown, Bucket, Job, Page, PageRequest } from '../../../../core/api/api.types';
import { NotificationService } from '../../../../core/services/notification.service';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { FilterOption } from '../../../../shared/models/filter.model';
import { AsyncData, asyncIdle } from '../../../../shared/models/loading-state.model';
import { ReportFilter, TimePreset } from '../../../../shared/models/report-filter.model';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { FiltersService } from '../../../../shared/services/filters.service';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { LineChartComponent } from '../../../../shared/ui/charts/line-chart.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { toAsyncData } from '../../../../shared/utils/async-state';
import { BreakdownTableComponent } from '../../components/breakdown-table/breakdown-table.component';
import { CorrelationChartComponent } from '../../components/correlation-chart/correlation-chart.component';
import { DurationHistogramComponent } from '../../components/duration-histogram/duration-histogram.component';
import { JobsExplorerTableComponent } from '../../components/jobs-explorer-table/jobs-explorer-table.component';
import { ReportsFiltersComponent } from '../../components/reports-filters/reports-filters.component';
import { ReportsSummaryComponent } from '../../components/reports-summary/reports-summary.component';
import { StatusBreakdownChartComponent } from '../../components/status-breakdown-chart/status-breakdown-chart.component';
import { ReportScope, ReportScopeKind, ReportView } from '../../models/report.model';
import { AggregationService } from '../../services/aggregation.service';
import { ReportsService } from '../../services/reports.service';

const DEBOUNCE_MS = 300;
const DEFAULT_PAGE_SIZE = 25;

interface Query {
  f: ReportFilter;
  scope: ReportScope;
}

/** The filter as the list endpoints need it: the scope entity becomes a filter value. */
function scopedFilter(f: ReportFilter, scope: ReportScope): ReportFilter {
  switch (scope.kind) {
    case 'team':
      return { ...f, team_ids: [scope.id] };
    case 'runner':
      return { ...f, runner_ids: [scope.id] };
    case 'project':
      return { ...f, project_ids: [scope.id] };
    default:
      return f;
  }
}

@Component({
  selector: 'app-reports-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageContainerComponent,
    ButtonComponent,
    ErrorStateComponent,
    LineChartComponent,
    ReportsFiltersComponent,
    ReportsSummaryComponent,
    StatusBreakdownChartComponent,
    DurationHistogramComponent,
    CorrelationChartComponent,
    BreakdownTableComponent,
    JobsExplorerTableComponent,
  ],
  templateUrl: './reports-page.component.html',
})
export class ReportsPageComponent {

  readonly filter: FiltersService['filter'];
  readonly filterError = signal<string | null>(null);

  readonly scopeKind = signal<ReportScopeKind>('all');
  readonly scopeId = signal<number | null>(null);
  readonly teamOptions = signal<FilterOption[]>([]);
  readonly runnerOptions = signal<FilterOption[]>([]);
  readonly tagOptions = signal<FilterOption[]>([]);
  private readonly projectResults = signal<FilterOption[]>([]);
  private readonly selectedProject = signal<FilterOption | null>(null);
  private readonly projectQuery = signal('');

  readonly exporting = signal(false);
  readonly jobsPage = signal(1);
  readonly jobsPageSize = signal(DEFAULT_PAGE_SIZE);
  private readonly refresh = signal(0);
  private readonly pageRequest$ = new BehaviorSubject<PageRequest>({ page: 1, per_page: DEFAULT_PAGE_SIZE });

  readonly view = signal<AsyncData<ReportView>>(asyncIdle());
  readonly tags = signal<AsyncData<Breakdown[]>>(asyncIdle());
  readonly jobs = signal<AsyncData<Page<Job>>>(asyncIdle());

  /** Null while a team, runner or project scope has no entity chosen yet. */
  readonly scope = computed<ReportScope | null>(() => {
    const kind = this.scopeKind();
    if (kind === 'all') return { kind };
    const id = this.scopeId();
    return id === null ? null : { kind, id };
  });

  readonly projectOptions = computed<FilterOption[]>(() => {
    const results = this.projectResults();
    const sel = this.selectedProject();
    return sel && !results.some((o) => o.value === sel.value) ? [sel, ...results] : results;
  });

  readonly summary = computed(() => {
    const v = this.view().data;
    return v ? this.aggregation.toSummary(v) : null;
  });
  readonly statusData = computed(() => {
    const v = this.view().data;
    return v ? this.aggregation.statusBreakdown(v.by_status) : null;
  });
  readonly volume = computed(() => {
    const v = this.view().data;
    return v ? this.aggregation.volumeSeries(v.series, this.filter().bucket) : null;
  });
  readonly durationBars = computed(() => {
    const v = this.view().data;
    return v ? this.aggregation.avgDurationBars(v.series, this.filter().bucket) : null;
  });
  readonly bubbles = computed(() => {
    const t = this.tags().data;
    return t ? this.aggregation.tagBubbles(t) : null;
  });
  readonly showBreakdown = computed(() => this.scopeKind() === 'team' || this.scopeKind() === 'project');

  constructor(
    private readonly reports: ReportsService,
    private readonly aggregation: AggregationService,
    private readonly filters: FiltersService,
    private readonly filterOptions: FilterOptionsService,
    private readonly notification: NotificationService,
  ) {
    this.filter = this.filters.filter;
    this.loadOptions(this.filterOptions.teams(), this.teamOptions);
    this.loadOptions(this.filterOptions.runners(), this.runnerOptions);
    this.loadOptions(this.filterOptions.tags(), this.tagOptions);

    toObservable(this.projectQuery)
      .pipe(
        debounceTime(DEBOUNCE_MS),
        distinctUntilChanged(),
        switchMap((q) => this.filterOptions.projects(q).pipe(catchError(() => of([] as FilterOption[])))),
        takeUntilDestroyed(),
      )
      .subscribe((o) => this.projectResults.set(o));

    const query$ = combineLatest([
      this.filters.filter$,
      toObservable(this.scope),
      toObservable(this.refresh),
    ]).pipe(
      debounceTime(DEBOUNCE_MS),
      map(([f, scope]): Query | null => {
        const err = this.filters.validate(f);
        this.filterError.set(err);
        return err || scope === null ? null : { f: this.filters.resolve(f), scope };
      }),
      share(),
    );

    this.bind(query$, this.view, (q) => this.reports.load(q.scope, q.f));
    this.bind(query$, this.tags, (q) => this.reports.tags(scopedFilter(q.f, q.scope)));

    query$
      .pipe(
        switchMap((q) => {
          if (!q) return of(asyncIdle<Page<Job>>());
          this.setPage(1);
          return this.pageRequest$.pipe(
            switchMap((p) => toAsyncData(this.reports.searchJobs(scopedFilter(q.f, q.scope), p))),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((v) => this.jobs.set(v));
  }

  private loadOptions(source: Observable<FilterOption[]>, target: WritableSignal<FilterOption[]>): void {
    source
      .pipe(
        catchError(() => of([] as FilterOption[])),
        takeUntilDestroyed(),
      )
      .subscribe((o) => target.set(o));
  }

  private bind<T>(
    query$: Observable<Query | null>,
    target: WritableSignal<AsyncData<T>>,
    load: (q: Query) => Observable<T>,
  ): void {
    query$
      .pipe(
        switchMap((q) => (q ? toAsyncData(load(q)) : of(asyncIdle<T>()))),
        takeUntilDestroyed(),
      )
      .subscribe((v) => target.set(v));
  }

  private setPage(page: number, perPage: number = this.jobsPageSize()): void {
    this.jobsPage.set(page);
    this.jobsPageSize.set(perPage);
    this.pageRequest$.next({ page, per_page: perPage });
  }

  reload(): void {
    this.refresh.update((n) => n + 1);
  }

  onPreset(p: TimePreset): void {
    this.filters.applyPreset(p);
  }

  onRange(r: { from: Date; to: Date }): void {
    this.filters.update(r);
  }

  onBucket(bucket: Bucket): void {
    this.filters.update({ bucket });
  }

  onFilterChange(patch: Partial<ReportFilter>): void {
    this.filters.update(patch);
  }

  onScopeKind(kind: ReportScopeKind): void {
    this.scopeKind.set(kind);
    this.scopeId.set(null);
    this.selectedProject.set(null);
  }

  onScopeId(id: number | null): void {
    this.scopeId.set(id);
    if (this.scopeKind() === 'project') {
      this.selectedProject.set(this.projectOptions().find((o) => o.value === id) ?? null);
    }
  }

  onProjectSearch(q: string): void {
    this.projectQuery.set(q);
  }

  onJobsPage(page: number): void {
    this.setPage(page);
  }

  onJobsPageSize(size: number): void {
    this.setPage(1, size);
  }

  export(format: 'csv' | 'json'): void {
    const scope = this.scope();
    if (this.exporting() || scope === null || this.filterError() !== null) return;
    this.exporting.set(true);
    this.reports.exportJobs(scopedFilter(this.filters.resolve(this.filter()), scope), format).subscribe({
      next: () => this.exporting.set(false),
      error: (err: unknown) => {
        this.exporting.set(false);
        if (needsLocalToast(err)) this.notification.error(errorMessage(err));
      },
    });
  }
}
