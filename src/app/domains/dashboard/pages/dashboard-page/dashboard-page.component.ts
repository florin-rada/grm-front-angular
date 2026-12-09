import {
  ChangeDetectionStrategy,
  Component,
  WritableSignal,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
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
import {
  Bucket,
  Overview,
  TopOffenders,
  UtilizationReport,
} from '../../../../core/api/api.types';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { ChartDataPoint, ChartSeries } from '../../../../shared/models/chart.model';
import { FilterOption } from '../../../../shared/models/filter.model';
import { AsyncData, asyncIdle } from '../../../../shared/models/loading-state.model';
import { ReportFilter, TimePreset } from '../../../../shared/models/report-filter.model';
import { CostCalculationService } from '../../../../shared/services/cost-calculation.service';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { FiltersService } from '../../../../shared/services/filters.service';
import { TimeWindowFilterComponent } from '../../../../shared/ui/filters/time-window-filter.component';
import { EmptyStateComponent } from '../../../../shared/ui/states/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { toAsyncData } from '../../../../shared/utils/async-state';
import { CostsService } from '../../../costs';
import { InsightView, InsightsFeedComponent, InsightsService } from '../../../insights';
import { CostDistributionChartComponent } from '../../components/cost-distribution-chart/cost-distribution-chart.component';
import { CostTrendChartComponent } from '../../components/cost-trend-chart/cost-trend-chart.component';
import { KpiRowComponent } from '../../components/kpi-row/kpi-row.component';
import { RecentFailuresTableComponent } from '../../components/recent-failures-table/recent-failures-table.component';
import { TopOffendersTableComponent } from '../../components/top-offenders-table/top-offenders-table.component';
import { UtilizationChartComponent } from '../../components/utilization-chart/utilization-chart.component';
import { DashboardScope, KpiItem, OffenderTab } from '../../models/dashboard.model';
import { DashboardService } from '../../services/dashboard.service';

const DEBOUNCE_MS = 300;
const INSIGHTS_LIMIT = 5;

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    PageContainerComponent,
    TimeWindowFilterComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    KpiRowComponent,
    CostTrendChartComponent,
    CostDistributionChartComponent,
    TopOffendersTableComponent,
    UtilizationChartComponent,
    RecentFailuresTableComponent,
    InsightsFeedComponent,
  ],
  templateUrl: './dashboard-page.component.html',
})
export class DashboardPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly costs = inject(CostsService);
  private readonly insightsService = inject(InsightsService);
  private readonly filters = inject(FiltersService);
  private readonly filterOptions = inject(FilterOptionsService);
  private readonly calc = inject(CostCalculationService);

  readonly paths = APP_PATHS;
  readonly filter = this.filters.filter;
  readonly filterError = computed(() => this.filters.validate(this.filter()));
  readonly teamId = computed(() => this.filter().team_ids[0] ?? null);
  readonly teamOptions = signal<FilterOption[]>([]);

  readonly overview = signal<AsyncData<Overview>>(asyncIdle());
  readonly utilization = signal<AsyncData<UtilizationReport>>(asyncIdle());
  readonly offenders = signal<AsyncData<TopOffenders>>(asyncIdle());
  readonly trend = signal<AsyncData<ChartSeries[]>>(asyncIdle());
  readonly insights = signal<AsyncData<InsightView[]>>(asyncIdle());

  readonly tab = signal<OffenderTab>('cost-runners');
  private readonly selectedCurrency = signal<string | null>(null);

  private readonly retryOverview$ = new BehaviorSubject(0);
  private readonly retryUtilization$ = new BehaviorSubject(0);
  private readonly retryOffenders$ = new BehaviorSubject(0);
  private readonly retryTrend$ = new BehaviorSubject(0);
  private readonly retryInsights$ = new BehaviorSubject(0);

  readonly kpis = computed<KpiItem[] | null>(() => {
    const o = this.overview().data;
    return o ? this.dashboard.toKpis(o) : null;
  });

  /** True once the overview confirms the scope has no runners at all. */
  readonly noRunners = computed(() => {
    const o = this.overview();
    return o.state === 'success' && o.data !== null && o.data.total_runners === 0;
  });

  readonly currencies = computed(() => {
    const c = this.offenders().data?.by_cost;
    return [
      ...new Set([
        ...Object.keys(c?.runners ?? {}),
        ...Object.keys(c?.projects ?? {}),
        ...Object.keys(c?.jobs ?? {}),
      ]),
    ].sort();
  });

  readonly currency = computed(() => {
    const sel = this.selectedCurrency();
    const all = this.currencies();
    return sel !== null && all.includes(sel) ? sel : (all[0] ?? null);
  });

  readonly distribution = computed<ChartDataPoint[]>(() => {
    const c = this.currency();
    const list = c === null ? [] : (this.offenders().data?.by_cost?.runners?.[c] ?? []);
    return list
      .filter((x) => x.cost !== undefined)
      .map((x) => ({
        name: x.label || `Runner #${x.id}`,
        value: this.calc.amountFor([x.cost!], c as string),
      }));
  });

  readonly utilizationData = computed<ChartDataPoint[] | null>(() => {
    const u = this.utilization().data;
    return u ? this.dashboard.utilizationChart(u) : null;
  });

  readonly utilizationEmpty = computed(() => (this.utilization().data?.runners.length ?? 0) === 0);

  constructor() {
    this.filterOptions
      .teams()
      .pipe(
        catchError(() => of([] as FilterOption[])),
        takeUntilDestroyed(),
      )
      .subscribe((t) => this.teamOptions.set(t));

    const debounced$ = this.filters.filter$.pipe(debounceTime(DEBOUNCE_MS), share());
    const valid$ = debounced$.pipe(map((f) => (this.filters.validate(f) ? null : f)));

    // Overview and insights ignore the time window, so they are keyed on scope only.
    this.bind(
      debounced$.pipe(map((f) => this.scope(f))),
      (s) => JSON.stringify(s),
      this.retryOverview$,
      this.overview,
      (s) => this.dashboard.overview(s),
    );
    this.bind(
      debounced$.pipe(map((f) => f.runner_ids)),
      (ids) => JSON.stringify(ids),
      this.retryInsights$,
      this.insights,
      (ids) =>
        this.insightsService
          .list(
            { status: 'open', types: [], severities: [], runner_ids: ids },
            { page: 1, per_page: INSIGHTS_LIMIT },
          )
          .pipe(map((p) => p.items)),
    );

    const windowKey = (f: ReportFilter | null): string =>
      f === null ? 'invalid' : JSON.stringify(this.filters.toQueryParams(f, ['bucket']));
    this.bind(valid$, windowKey, this.retryUtilization$, this.utilization, (f) =>
      this.dashboard.utilization(f),
    );
    this.bind(valid$, windowKey, this.retryOffenders$, this.offenders, (f) =>
      this.dashboard.topOffenders(f),
    );
    this.bind(
      valid$,
      (f) => (f === null ? 'invalid' : JSON.stringify(this.filters.toQueryParams(f))),
      this.retryTrend$,
      this.trend,
      (f) => this.costs.trends(f).pipe(map((p) => this.costs.trendToSeries(p, f.bucket))),
    );
  }

  private scope(f: ReportFilter): DashboardScope {
    return { team_ids: f.team_ids, runner_ids: f.runner_ids, tags: f.tags };
  }

  /** `null` queries (an invalid window) leave the card idle. */
  private bind<Q, T>(
    query$: Observable<Q | null>,
    key: (q: Q | null) => string,
    retry$: BehaviorSubject<number>,
    target: WritableSignal<AsyncData<T>>,
    load: (q: Q) => Observable<T>,
  ): void {
    combineLatest([query$.pipe(distinctUntilChanged((a, b) => key(a) === key(b))), retry$])
      .pipe(
        switchMap(([q]) => (q === null ? of(asyncIdle<T>()) : toAsyncData(load(q)))),
        takeUntilDestroyed(),
      )
      .subscribe((v) => target.set(v));
  }

  retryOverview(): void {
    this.retryOverview$.next(this.retryOverview$.value + 1);
  }
  retryUtilization(): void {
    this.retryUtilization$.next(this.retryUtilization$.value + 1);
  }
  retryOffenders(): void {
    this.retryOffenders$.next(this.retryOffenders$.value + 1);
  }
  retryTrend(): void {
    this.retryTrend$.next(this.retryTrend$.value + 1);
  }
  retryInsights(): void {
    this.retryInsights$.next(this.retryInsights$.value + 1);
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

  onTeamSelect(value: string): void {
    this.onTeam(value === '' ? null : Number(value));
  }

  onTab(t: OffenderTab): void {
    this.tab.set(t);
  }

  onCurrency(c: string): void {
    this.selectedCurrency.set(c);
  }

  trackByValue = (_: number, o: FilterOption) => o.value;
}
