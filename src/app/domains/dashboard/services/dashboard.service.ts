import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Overview, TopOffenders, UtilizationReport } from '../../../core/api/api.types';
import { ApiClientService } from '../../../core/services/api-client.service';
import { ChartDataPoint } from '../../../shared/models/chart.model';
import { ReportFilter } from '../../../shared/models/report-filter.model';
import { CostCalculationService } from '../../../shared/services/cost-calculation.service';
import { FiltersService } from '../../../shared/services/filters.service';
import { CostsService } from '../../costs';
import { DashboardScope, KpiItem } from '../models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(ApiClientService);
  private readonly filters = inject(FiltersService);
  private readonly costs = inject(CostsService);
  private readonly calc = inject(CostCalculationService);

  /** Scope only decides which runners count; the endpoint ignores from/to. */
  overview(s: DashboardScope): Observable<Overview> {
    return this.api.get<Overview>('/dashboard/overview', {
      team_id: s.team_ids,
      runner_id: s.runner_ids,
      tag: s.tags,
    });
  }

  utilization(f: ReportFilter): Observable<UtilizationReport> {
    return this.costs.utilization(f);
  }

  topOffenders(f: ReportFilter, limit = 5): Observable<TopOffenders> {
    return this.api.get<TopOffenders>('/dashboard/top_offenders', {
      ...this.filters.toQueryParams(f, ['bucket']),
      limit,
    });
  }

  toKpis(o: Overview): KpiItem[] {
    const ins = o.open_insights ?? {};
    const critical = ins.critical ?? 0;
    const warning = ins.warning ?? 0;
    const info = ins.info ?? 0;
    return [
      { label: 'Runners', value: String(o.total_runners) },
      { label: 'Active runners', value: String(o.active_runners) },
      { label: 'Running jobs', value: String(o.running_jobs) },
      { label: 'Pending jobs', value: String(o.pending_jobs) },
      {
        label: 'Failures (24h)',
        value: String(o.failures_24h),
        tone: o.failures_24h > 0 ? 'bad' : 'good',
      },
      { label: 'Cost today', value: this.calc.formatMoneys(o.cost_today) },
      {
        label: 'Open insights',
        value: `${critical} critical · ${warning} warning · ${info} info`,
        tone: critical > 0 ? 'bad' : 'neutral',
      },
    ];
  }

  /** The server already sorts by utilization, highest first. */
  utilizationChart(u: UtilizationReport, top = 10): ChartDataPoint[] {
    return u.runners.slice(0, top).map((r) => ({
      name: r.description || `Runner #${r.runner_id}`,
      value: r.utilization_pct ?? 0,
    }));
  }
}
