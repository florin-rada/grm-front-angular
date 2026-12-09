import {
  ChangeDetectionStrategy,
  Component,
  WritableSignal,
  computed,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Observable, catchError, combineLatest, debounceTime, map, of, share, switchMap } from 'rxjs';
import { errorMessage, needsLocalToast } from '../../../../core/api/api-error';
import {
  Anomaly,
  Bucket,
  CostGroupBy,
  CostReport,
  JobCost,
  RunnerCost,
  UtilizationReport,
} from '../../../../core/api/api.types';
import { NotificationService } from '../../../../core/services/notification.service';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { ChartSeries } from '../../../../shared/models/chart.model';
import { FilterOption } from '../../../../shared/models/filter.model';
import { AsyncData, asyncIdle } from '../../../../shared/models/loading-state.model';
import { ReportFilter, TimePreset } from '../../../../shared/models/report-filter.model';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { FiltersService } from '../../../../shared/services/filters.service';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { toAsyncData } from '../../../../shared/utils/async-state';
import { AnomaliesListComponent } from '../../components/anomalies-list/anomalies-list.component';
import { CostBreakdownTableComponent } from '../../components/cost-breakdown-table/cost-breakdown-table.component';
import { CostsTrendChartComponent } from '../../components/cost-trend-chart/cost-trend-chart.component';
import { CostsFiltersComponent } from '../../components/costs-filters/costs-filters.component';
import { EfficiencyPanelComponent } from '../../components/efficiency-panel/efficiency-panel.component';
import { ExpensiveJobsTableComponent } from '../../components/expensive-jobs-table/expensive-jobs-table.component';
import { TopRunnersTableComponent } from '../../components/top-runners-table/top-runners-table.component';
import { UnpricedBannerComponent } from '../../components/unpriced-banner/unpriced-banner.component';
import { EfficiencyMetric } from '../../models/cost.model';
import { CostsService } from '../../services/costs.service';

const DEBOUNCE_MS = 300;

interface Query {
  f: ReportFilter;
}

interface ReportQuery extends Query {
  groupBy: CostGroupBy;
}

@Component({
  selector: 'app-costs-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageContainerComponent,
    ButtonComponent,
    ErrorStateComponent,
    CostsFiltersComponent,
    UnpricedBannerComponent,
    EfficiencyPanelComponent,
    CostsTrendChartComponent,
    AnomaliesListComponent,
    CostBreakdownTableComponent,
    ExpensiveJobsTableComponent,
    TopRunnersTableComponent,
  ],
  templateUrl: './costs-page.component.html',
})
export class CostsPageComponent {

  readonly filter: FiltersService['filter'];
  readonly groupBy = signal<CostGroupBy>('team');
  readonly filterError = signal<string | null>(null);
  readonly teamOptions = signal<FilterOption[]>([]);
  readonly exporting = signal(false);
  readonly selectedCurrency = signal<string | null>(null);
  private readonly refresh = signal(0);

  readonly report = signal<AsyncData<CostReport>>(asyncIdle());
  readonly utilization = signal<AsyncData<UtilizationReport>>(asyncIdle());
  readonly trend = signal<AsyncData<ChartSeries[]>>(asyncIdle());
  readonly topJobs = signal<AsyncData<Record<string, JobCost[]>>>(asyncIdle());
  readonly topRunners = signal<AsyncData<Record<string, RunnerCost[]>>>(asyncIdle());
  readonly anomalies = signal<AsyncData<Anomaly[]>>(asyncIdle());

  readonly teamId = computed(() => this.filter().team_ids[0] ?? null);

  readonly efficiency = computed<EfficiencyMetric | null>(() => {
    const r = this.report().data;
    return r ? this.costs.efficiency(r, this.utilization().data) : null;
  });

  readonly currencies = computed(() => {
    const set = new Set<string>([
      ...Object.keys(this.topJobs().data ?? {}),
      ...Object.keys(this.topRunners().data ?? {}),
    ]);
    return [...set].sort();
  });

  readonly currency = computed(() => {
    const sel = this.selectedCurrency();
    const all = this.currencies();
    return sel !== null && all.includes(sel) ? sel : (all[0] ?? null);
  });

  readonly jobsForCurrency = computed<JobCost[]>(() => {
    const c = this.currency();
    return c === null ? [] : (this.topJobs().data?.[c] ?? []);
  });

  readonly runnersForCurrency = computed<RunnerCost[]>(() => {
    const c = this.currency();
    return c === null ? [] : (this.topRunners().data?.[c] ?? []);
  });

  constructor(
    private readonly costs: CostsService,
    private readonly filters: FiltersService,
    private readonly notification: NotificationService,
    private readonly filterOptions: FilterOptionsService,
  ) {
    this.filter = this.filters.filter;
    this.filterOptions
      .teams()
      .pipe(
        catchError(() => of([] as FilterOption[])),
        takeUntilDestroyed(),
      )
      .subscribe((t) => this.teamOptions.set(t));

    // The cards depend on the filter only; group-by feeds the cost report alone.
    const query$ = combineLatest([this.filters.filter$, toObservable(this.refresh)]).pipe(
      debounceTime(DEBOUNCE_MS),
      map(([f]): Query | null => {
        const err = this.filters.validate(f);
        this.filterError.set(err);
        return err ? null : { f: this.filters.resolve(f) };
      }),
      share(),
    );
    const reportQuery$ = combineLatest([query$, toObservable(this.groupBy)]).pipe(
      map(([q, groupBy]): ReportQuery | null => (q ? { ...q, groupBy } : null)),
    );

    this.bind(reportQuery$, this.report, (q) => this.costs.report(q.f, q.groupBy));
    this.bind(query$, this.utilization, (q) => this.costs.utilization(q.f));
    this.bind(query$, this.trend, (q) =>
      this.costs.trends(q.f).pipe(map((p) => this.costs.trendToSeries(p, q.f.bucket))),
    );
    this.bind(query$, this.topJobs, (q) => this.costs.topJobs(q.f));
    this.bind(query$, this.topRunners, (q) => this.costs.topRunners(q.f));
    this.bind(query$, this.anomalies, (q) => this.costs.anomalies(q.f));
  }

  private bind<T, Q extends Query>(
    query$: Observable<Q | null>,
    target: WritableSignal<AsyncData<T>>,
    load: (q: Q) => Observable<T>,
  ): void {
    query$
      .pipe(
        switchMap((q) => (q ? toAsyncData(load(q)) : of(asyncIdle<T>()))),
        takeUntilDestroyed(),
      )
      .subscribe((v) => target.set(v));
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

  onTeam(id: number | null): void {
    this.filters.update({ team_ids: id === null ? [] : [id] });
  }

  onGroupBy(g: CostGroupBy): void {
    this.groupBy.set(g);
  }

  onCurrency(value: string): void {
    this.selectedCurrency.set(value);
  }

  exportCsv(): void {
    if (this.exporting() || this.filterError() !== null) return;
    this.exporting.set(true);
    this.costs.exportCsv(this.filters.resolve(this.filter()), this.groupBy()).subscribe({
      next: () => this.exporting.set(false),
      error: (err: unknown) => {
        this.exporting.set(false);
        if (needsLocalToast(err)) this.notification.error(errorMessage(err));
      },
    });
  }
}
