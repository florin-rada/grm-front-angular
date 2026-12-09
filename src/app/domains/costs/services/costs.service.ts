import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Anomaly,
  Bucket,
  CostGroupBy,
  CostReport,
  JobCost,
  Money,
  RunnerCost,
  TrendPoint,
  UtilizationReport,
} from '../../../core/api/api.types';
import { ApiClientService } from '../../../core/services/api-client.service';
import { ChartSeries } from '../../../shared/models/chart.model';
import { ReportFilter } from '../../../shared/models/report-filter.model';
import { CostCalculationService } from '../../../shared/services/cost-calculation.service';
import { DateAggregationService } from '../../../shared/services/date-aggregation.service';
import { ExportService } from '../../../shared/services/export.service';
import { FiltersService } from '../../../shared/services/filters.service';
import { EfficiencyMetric } from '../models/cost.model';

const round1 = (n: number): number => Math.round(n * 10) / 10;

@Injectable({ providedIn: 'root' })
export class CostsService {
  private readonly api = inject(ApiClientService);
  private readonly filters = inject(FiltersService);
  private readonly exporter = inject(ExportService);
  private readonly calc = inject(CostCalculationService);
  private readonly dates = inject(DateAggregationService);

  report(f: ReportFilter, groupBy: CostGroupBy): Observable<CostReport> {
    return this.api.get<CostReport>('/reports/cost', {
      ...this.filters.toQueryParams(f, ['bucket']),
      group_by: groupBy,
    });
  }

  trends(f: ReportFilter): Observable<TrendPoint[]> {
    return this.api.get<TrendPoint[]>('/reports/cost/trends', this.filters.toQueryParams(f));
  }

  topJobs(f: ReportFilter, limit = 10): Observable<Record<string, JobCost[]>> {
    return this.api.get<Record<string, JobCost[]>>('/reports/cost/top_jobs', {
      ...this.filters.toQueryParams(f, ['bucket']),
      limit,
    });
  }

  topRunners(f: ReportFilter, limit = 10): Observable<Record<string, RunnerCost[]>> {
    return this.api.get<Record<string, RunnerCost[]>>('/reports/cost/top_runners', {
      ...this.filters.toQueryParams(f, ['bucket']),
      limit,
    });
  }

  anomalies(f: ReportFilter): Observable<Anomaly[]> {
    return this.api.get<Anomaly[]>('/reports/cost/anomalies', this.filters.toQueryParams(f, ['bucket']));
  }

  utilization(f: ReportFilter): Observable<UtilizationReport> {
    return this.api.get<UtilizationReport>(
      '/dashboard/runner_utilization',
      this.filters.toQueryParams(f, ['bucket']),
    );
  }

  exportCsv(f: ReportFilter, groupBy: CostGroupBy): Observable<void> {
    return this.exporter.download(
      '/export/cost_report.csv',
      { ...this.filters.toQueryParams(f, ['bucket']), group_by: groupBy },
      'cost-report.csv',
    );
  }

  /** One series per currency; currencies are never combined (ADR-0012). */
  trendToSeries(points: TrendPoint[], bucket: Bucket): ChartSeries[] {
    const currencies = this.calc.currencies(...points.map((p) => p.costs ?? []));
    return currencies.map((currency) => ({
      name: currency,
      series: points.map((p) => ({
        name: this.dates.bucketLabel(p.bucket_start ?? '', bucket),
        value: this.calc.amountFor(p.costs ?? [], currency),
      })),
    }));
  }

  efficiency(r: CostReport, u: UtilizationReport | null): EfficiencyMetric {
    const totalJobs = (r.groups ?? []).reduce((s, g) => s + (g.job_count ?? 0), 0);
    const unpricedJobs = r.unpriced_jobs ?? 0;
    const pricedJobs = Math.max(0, totalJobs - unpricedJobs);
    // Priced jobs are counted across all currencies, so a per-currency total divided by them
    // would be wrong with 2+ currencies: show no cost per job then (ADR-0012).
    const singleCurrency = (r.totals ?? []).length < 2;
    const costPerJob = (singleCurrency ? (r.totals ?? []) : [])
      .map((m) => this.calc.divide(m, pricedJobs))
      .filter((m): m is Money => m !== null);
    const runners = u?.runners ?? [];
    const avgUtilizationPct = runners.length
      ? round1(runners.reduce((s, x) => s + (x.utilization_pct ?? 0), 0) / runners.length)
      : null;
    return {
      avgUtilizationPct,
      costPerJob,
      pricedJobs,
      unpricedJobs,
      unpricedSharePct: totalJobs > 0 ? round1((unpricedJobs / totalJobs) * 100) : 0,
    };
  }
}
