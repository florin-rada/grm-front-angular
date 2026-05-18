import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { ChartSeries } from '../../../shared/models/chart.model';
import { CostCalculationService } from '../../../shared/services/cost-calculation.service';
import { DateAggregationService } from '../../../shared/services/date-aggregation.service';
import {
  AggregateCost,
  CostBreakdown,
  CostFilter,
  EfficiencyMetric,
  ExpensiveJob,
} from '../models/cost.model';

@Injectable({ providedIn: 'root' })
export class CostsService {
  constructor(
    private readonly costCalculation: CostCalculationService,
    private readonly dateAggregation: DateAggregationService,
  ) {}

  getCostBreakdown(filter?: CostFilter): Observable<CostBreakdown> {
    const byTeam: AggregateCost[] = [
      { name: 'Platform', cost: 4821.5, delta: { value: 312.4, percent: 6.9, direction: 'up' } },
      { name: 'Frontend', cost: 2347.8, delta: { value: -89.2, percent: 3.7, direction: 'down' } },
      { name: 'Backend', cost: 3612.2, delta: { value: 201.7, percent: 5.9, direction: 'up' } },
      { name: 'Data', cost: 1894.4, delta: { value: -43.1, percent: 2.2, direction: 'down' } },
    ];

    const byProject: AggregateCost[] = [
      { name: 'frontend-ci', cost: 2347.8, delta: { value: -89.2, percent: 3.7, direction: 'down' } },
      { name: 'backend-api', cost: 3612.2, delta: { value: 201.7, percent: 5.9, direction: 'up' } },
      { name: 'data-pipeline', cost: 1894.4, delta: { value: -43.1, percent: 2.2, direction: 'down' } },
      { name: 'deploy', cost: 1123.6, delta: { value: 78.9, percent: 7.6, direction: 'up' } },
      { name: 'lint', cost: 697.8, delta: { value: 12.4, percent: 1.8, direction: 'up' } },
    ];

    const byRunner: AggregateCost[] = [
      { name: 'runner-prod-01', cost: 2910.3, delta: { value: 189.4, percent: 6.9, direction: 'up' } },
      { name: 'runner-prod-02', cost: 2544.7, delta: { value: -67.8, percent: 2.6, direction: 'down' } },
      { name: 'runner-dev-01', cost: 1832.1, delta: { value: 95.2, percent: 5.5, direction: 'up' } },
      { name: 'runner-staging-01', cost: 1421.9, delta: { value: -22.3, percent: 1.5, direction: 'down' } },
      { name: 'runner-shared-01', cost: 966.8, delta: { value: 44.1, percent: 4.8, direction: 'up' } },
    ];

    return of({ byTeam, byProject, byRunner }).pipe(delay(600));
  }

  getCostTrend(dateRange?: { from: Date; to: Date }): Observable<ChartSeries[]> {
    const today = new Date();
    const series = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (29 - i));
      const label = d.toISOString().slice(0, 10);
      const base = 380 + Math.random() * 120;
      return { name: label, value: Math.round(base * 100) / 100 };
    });

    return of([{ name: 'Daily Cost', series }]).pipe(delay(400));
  }

  getEfficiencyMetrics(): Observable<EfficiencyMetric> {
    return of({ utilization: 72, idleCostPercent: 18, avgCostPerJob: 2.34 }).pipe(delay(300));
  }

  getExpensiveJobs(limit = 10): Observable<ExpensiveJob[]> {
    const jobs: ExpensiveJob[] = [
      { jobId: 'job-10482', pipeline: 'main:build-and-test', project: 'backend-api', runner: 'runner-prod-01', durationSeconds: 5420, cost: 12.48 },
      { jobId: 'job-10391', pipeline: 'release:docker-publish', project: 'frontend-ci', runner: 'runner-prod-02', durationSeconds: 4830, cost: 11.12 },
      { jobId: 'job-10274', pipeline: 'nightly:data-sync', project: 'data-pipeline', runner: 'runner-dev-01', durationSeconds: 7200, cost: 16.56 },
      { jobId: 'job-10185', pipeline: 'main:integration-tests', project: 'backend-api', runner: 'runner-prod-01', durationSeconds: 3960, cost: 9.11 },
      { jobId: 'job-10102', pipeline: 'staging:deploy', project: 'deploy', runner: 'runner-staging-01', durationSeconds: 2880, cost: 6.63 },
      { jobId: 'job-10099', pipeline: 'main:e2e', project: 'frontend-ci', runner: 'runner-shared-01', durationSeconds: 3300, cost: 7.59 },
      { jobId: 'job-10054', pipeline: 'main:security-scan', project: 'backend-api', runner: 'runner-prod-02', durationSeconds: 2700, cost: 6.21 },
      { jobId: 'job-10021', pipeline: 'nightly:lint-all', project: 'lint', runner: 'runner-dev-01', durationSeconds: 1980, cost: 4.56 },
      { jobId: 'job-09987', pipeline: 'release:tag', project: 'deploy', runner: 'runner-prod-01', durationSeconds: 1560, cost: 3.59 },
      { jobId: 'job-09941', pipeline: 'main:unit-tests', project: 'data-pipeline', runner: 'runner-shared-01', durationSeconds: 2400, cost: 5.52 },
    ];

    return of(jobs.slice(0, limit)).pipe(delay(500));
  }
}
