import { ChangeDetectionStrategy, Component, DestroyRef, Input, computed, numberAttribute, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, Observable, Subject, catchError, combineLatest, distinctUntilChanged, filter, map, of, switchMap } from 'rxjs';
import { ApiError, errorMessage } from '../../../../core/api/api-error';
import {
  Bucket,
  DEFAULT_PAGE,
  Job,
  Page,
  PageRequest,
  Pipeline,
  PipelineDetail,
  RunnerUpdate,
  RunnerView,
} from '../../../../core/api/api.types';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { NotificationService } from '../../../../core/services/notification.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { SessionStore } from '../../../../core/services/session.store';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { AsyncData, asyncIdle } from '../../../../shared/models/loading-state.model';
import { TimePreset } from '../../../../shared/models/report-filter.model';
import { FiltersService } from '../../../../shared/services/filters.service';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { LineChartComponent } from '../../../../shared/ui/charts/line-chart.component';
import { TimeWindowFilterComponent } from '../../../../shared/ui/filters/time-window-filter.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { InlineErrorComponent } from '../../../../shared/ui/states/inline-error.component';
import { TabItem, TabsComponent } from '../../../../shared/ui/tabs/tabs.component';
import { toAsyncData } from '../../../../shared/utils/async-state';
import { InsightView, InsightsFeedComponent } from '../../../insights';
import { AggregationService, ReportView, ReportsService, ReportsSummaryComponent } from '../../../reports';
import { JobSearchFormComponent } from '../../components/job-search-form/job-search-form.component';
import { JobsTableComponent } from '../../components/jobs-table/jobs-table.component';
import { PipelineDrawerComponent } from '../../components/pipeline-drawer/pipeline-drawer.component';
import { PipelinesTableComponent } from '../../components/pipelines-table/pipelines-table.component';
import { RunnerEditFormComponent } from '../../components/runner-edit-form/runner-edit-form.component';
import { RunnerSummaryComponent } from '../../components/runner-summary/runner-summary.component';
import { JobSearch, PipelineSearch } from '../../models/runner.model';
import { RunnerInsightsService } from '../../services/runner-insights.service';
import { RunnerJobsService } from '../../services/runner-jobs.service';
import { RunnerStateService } from '../../services/runner-state.service';
import { RunnersService } from '../../services/runners.service';

const NO_PAT_HINT = 'Add a GitLab personal access token in Settings to edit or pause runners.';
const NOT_FOUND = 'Runner not found or not visible to you.';

type TabKey = 'jobs' | 'pipelines' | 'insights' | 'report';

const TABS: TabItem[] = [
  { key: 'jobs', label: 'Jobs' },
  { key: 'pipelines', label: 'Pipelines' },
  { key: 'insights', label: 'Insights' },
  { key: 'report', label: 'Report' },
];

function toApiError(err: unknown): ApiError {
  return err instanceof ApiError ? err : new ApiError(0, 'unknown', errorMessage(err));
}

@Component({
  selector: 'app-runner-detail-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    PageContainerComponent,
    ButtonComponent,
    ErrorStateComponent,
    InlineErrorComponent,
    TabsComponent,
    TimeWindowFilterComponent,
    LineChartComponent,
    InsightsFeedComponent,
    ReportsSummaryComponent,
    RunnerSummaryComponent,
    RunnerEditFormComponent,
    JobSearchFormComponent,
    JobsTableComponent,
    PipelinesTableComponent,
    PipelineDrawerComponent,
  ],
  templateUrl: './runner-detail-page.component.html',
})
export class RunnerDetailPageComponent {

  private readonly runnerLoad$ = new Subject<number>();
  private readonly jobsLoad$ = new Subject<void>();
  private readonly pipelinesLoad$ = new Subject<void>();
  private readonly insightsLoad$ = new Subject<void>();
  private readonly pipelineLoad$ = new Subject<number>();
  private readonly reportRefresh = signal(0);
  private readonly reportEpoch = signal(0);

  readonly runnerId = signal<number | null>(null);

  @Input({ transform: numberAttribute }) set id(value: number) {
    this.runnerId.set(value);
    this.resetForRunner();
    this.runnerLoad$.next(value);
  }

  readonly tabs = TABS;
  readonly activeTab = signal<TabKey>('jobs');
  readonly filter: FiltersService['filter'];
  readonly filterError = computed(() => this.filters.validate(this.filter()));
  readonly settingsLink = APP_PATHS.settingsTab('gitlab');
  readonly runnersLink = APP_PATHS.runners;

  readonly runner = signal<RunnerView | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<ApiError | null>(null);

  readonly jobSearch = signal<JobSearch>({ order: 'desc' });
  readonly jobsPaging = signal<PageRequest>({ ...DEFAULT_PAGE });
  readonly jobs = signal<AsyncData<Page<Job>>>(asyncIdle());

  readonly pipelineSearch = signal<PipelineSearch>({});
  readonly pipelinesPaging = signal<PageRequest>({ ...DEFAULT_PAGE });
  readonly pipelines = signal<AsyncData<Page<Pipeline>>>(asyncIdle());
  readonly pipelineOpen = signal(false);
  readonly pipelineDetail = signal<AsyncData<PipelineDetail> | null>(null);

  readonly insights = signal<AsyncData<InsightView[]> | null>(null);
  readonly resolvingId = signal<number | null>(null);

  readonly report = signal<AsyncData<ReportView>>(asyncIdle());

  readonly saving = signal(false);
  readonly writeError = signal<ApiError | null>(null);

  readonly title = computed(() => {
    const r = this.runner();
    return r ? this.state.displayName(r) : 'Runner';
  });
  readonly notFound = computed(() => this.loadError()?.status === 404);
  readonly canAdmin = computed(() => {
    const r = this.runner();
    return r !== null && this.permission.canAdminRunner(r);
  });
  readonly runnerLoaded = computed(() => this.runner() !== null);
  readonly writeBlockedReason = computed(() => (this.session.gitlab()?.has_pat ? null : NO_PAT_HINT));
  readonly missingCredentials = computed(
    () => this.writeError()?.status === 412 || this.writeError()?.code === 'gitlab_credentials_missing',
  );
  readonly notFoundMessage = NOT_FOUND;

  readonly reportSummary = computed(() => {
    const v = this.report().data;
    return v ? this.aggregation.toSummary(v) : null;
  });
  readonly reportVolume = computed(() => {
    const v = this.report().data;
    return v ? this.aggregation.volumeSeries(v.series, this.filter().bucket) : null;
  });

  constructor(
    private readonly runnersService: RunnersService,
    private readonly jobsService: RunnerJobsService,
    private readonly insightsService: RunnerInsightsService,
    private readonly reports: ReportsService,
    private readonly aggregation: AggregationService,
    private readonly filters: FiltersService,
    private readonly state: RunnerStateService,
    private readonly notification: NotificationService,
    private readonly permission: PermissionService,
    private readonly session: SessionStore,
    private readonly destroyRef: DestroyRef,
  ) {
    this.filter = this.filters.filter;
    this.runnerLoad$
      .pipe(
        switchMap((id) => {
          this.loading.set(true);
          this.loadError.set(null);
          this.runner.set(null);
          return this.runnersService.get(id).pipe(
            map((r) => ({ r, err: null as ApiError | null })),
            catchError((e: unknown) => of({ r: null, err: toApiError(e) })),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ r, err }) => {
        this.loading.set(false);
        this.runner.set(r);
        this.loadError.set(err);
        if (r) this.jobsLoad$.next();
      });

    this.jobsLoad$
      .pipe(
        switchMap(() => {
          const id = this.runnerId();
          return id === null
            ? EMPTY
            : toAsyncData(this.jobsService.search(id, this.jobSearch(), this.jobsPaging()));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.jobs.set(d));

    this.pipelinesLoad$
      .pipe(
        switchMap(() => {
          const id = this.runnerId();
          return id === null
            ? EMPTY
            : toAsyncData(this.jobsService.listPipelines(id, this.pipelineSearch(), this.pipelinesPaging()));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.pipelines.set(d));

    this.pipelineLoad$
      .pipe(
        switchMap((pid) => toAsyncData(this.jobsService.getPipeline(pid))),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.pipelineDetail.set(d));

    this.insightsLoad$
      .pipe(
        switchMap(() => {
          const id = this.runnerId();
          return id === null ? EMPTY : toAsyncData(this.insightsService.open(id));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.insights.set(d));

    // Keyed on runner id, loaded flag and filter window only: a write to the runner or a tab switch
    // never refetches; re-entering the tab with the same key keeps the loaded report.
    combineLatest([
      toObservable(this.runnerId),
      toObservable(this.runnerLoaded),
      toObservable(this.activeTab),
      this.filters.filter$,
      toObservable(this.reportRefresh),
      toObservable(this.reportEpoch),
    ])
      .pipe(
        filter(([id, loaded, tab]) => id !== null && loaded && tab === 'report'),
        distinctUntilChanged(
          (a, b) =>
            a[0] === b[0] &&
            a[3].from.getTime() === b[3].from.getTime() &&
            a[3].to.getTime() === b[3].to.getTime() &&
            a[3].bucket === b[3].bucket &&
            a[4] === b[4] &&
            a[5] === b[5],
        ),
        // An invalid window resets the report (and cancels an in-flight request) so stale data never
        // sits next to the validation error.
        switchMap(([id, , , f]) =>
          this.filters.validate(f) !== null
            ? of(asyncIdle<ReportView>())
            : toAsyncData(this.reports.load({ kind: 'runner', id: id as number }, this.filters.resolve(f))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.report.set(d));
  }

  private resetForRunner(): void {
    this.runner.set(null); // runnerLoaded is false until the new runner arrives
    this.activeTab.set('jobs');
    this.jobSearch.set({ order: 'desc' });
    this.jobsPaging.set({ ...DEFAULT_PAGE });
    this.jobs.set(asyncIdle());
    this.pipelineSearch.set({});
    this.pipelinesPaging.set({ ...DEFAULT_PAGE });
    this.pipelines.set(asyncIdle());
    this.pipelineOpen.set(false);
    this.pipelineDetail.set(null);
    this.insights.set(null);
    this.writeError.set(null);
    this.report.set(asyncIdle());
    this.reportEpoch.update((n) => n + 1);
  }

  onTab(key: string): void {
    const tab = key as TabKey;
    this.activeTab.set(tab);
    if (tab === 'pipelines' && this.pipelines().state === 'idle') this.pipelinesLoad$.next();
    if (tab === 'insights' && this.insights() === null) this.insightsLoad$.next();
  }

  retry(): void {
    const id = this.runnerId();
    if (id !== null) this.runnerLoad$.next(id);
  }

  retryInsights(): void {
    this.insightsLoad$.next();
  }

  reloadReport(): void {
    this.reportRefresh.update((n) => n + 1);
  }

  onJobSearch(q: JobSearch): void {
    this.jobSearch.set(q);
    this.jobsPaging.update((p) => ({ ...p, page: 1 }));
    this.jobsLoad$.next();
  }

  onJobsPage(page: number): void {
    this.jobsPaging.update((p) => ({ ...p, page }));
    this.jobsLoad$.next();
  }

  onJobsPageSize(perPage: number): void {
    this.jobsPaging.set({ page: 1, per_page: perPage });
    this.jobsLoad$.next();
  }

  onPipelineSearch(q: PipelineSearch): void {
    this.pipelineSearch.set(q);
    this.pipelinesPaging.update((p) => ({ ...p, page: 1 }));
    this.pipelinesLoad$.next();
  }

  onPipelinesPage(page: number): void {
    this.pipelinesPaging.update((p) => ({ ...p, page }));
    this.pipelinesLoad$.next();
  }

  onPipelinesPageSize(perPage: number): void {
    this.pipelinesPaging.set({ page: 1, per_page: perPage });
    this.pipelinesLoad$.next();
  }

  openPipeline(id: number): void {
    this.pipelineDetail.set(null);
    this.pipelineOpen.set(true);
    this.pipelineLoad$.next(id);
  }

  closePipeline(): void {
    this.pipelineOpen.set(false);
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

  onPauseToggle(): void {
    const r = this.runner();
    if (r?.id === undefined) return;
    const request = r.paused ? this.runnersService.resume(r.id) : this.runnersService.pause(r.id);
    this.write(request, r.paused ? 'Runner resumed.' : 'Runner paused.');
  }

  onSave(patch: RunnerUpdate): void {
    const r = this.runner();
    if (r?.id === undefined) return;
    this.write(this.runnersService.update(r.id, patch), 'Runner updated.');
  }

  onResolveInsight(id: number): void {
    this.resolvingId.set(id);
    this.insightsService
      .resolve(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: () => {
        this.resolvingId.set(null);
        this.notification.success('Insight resolved.');
        this.insightsLoad$.next();
      },
      error: (err: unknown) => {
        this.resolvingId.set(null);
        if (err instanceof ApiError && err.status === 409) {
          this.notification.info('Already resolved.');
          this.insightsLoad$.next();
        } else if (err instanceof ApiError && [403, 404, 422].includes(err.status)) {
          this.notification.error(err.message);
        }
      },
    });
  }

  private write(request: Observable<RunnerView>, success: string): void {
    this.saving.set(true);
    this.writeError.set(null);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.runner.set(updated);
        this.notification.success(success);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.writeError.set(toApiError(err));
      },
    });
  }
}
