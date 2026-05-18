import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';
import { DashboardData } from '../models/dashboard.model';
import { CostCalculationService } from '../../../shared/services/cost-calculation.service';
import { InsightsService } from '../../insights/services/insights.service';
import { ChartDataPoint, ChartSeries } from '../../../shared/models/chart.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly costCalc = inject(CostCalculationService);
  private readonly insightsService = inject(InsightsService);

  getDashboardData(): Observable<DashboardData> {
    const today = new Date();
    const series: ChartDataPoint[] = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (29 - i));
      const name = d.toISOString().slice(0, 10);
      const value = Math.round(400 + Math.random() * 800);
      return { name, value };
    });

    const costTrend: ChartSeries[] = [{ name: 'Cost (USD)', series }];

    const data: DashboardData = {
      kpis: {
        totalRunners: 42,
        activeRunners: 28,
        totalCostMtd: 18420.50,
        avgJobDurationSeconds: 185,
      },
      costTrend,
      topOffenders: [
        { runnerId: 'r-001', runnerName: 'runner-prod-01', cost: 3210.40, jobCount: 842, team: 'Platform' },
        { runnerId: 'r-002', runnerName: 'runner-prod-02', cost: 2875.00, jobCount: 710, team: 'Backend' },
        { runnerId: 'r-003', runnerName: 'runner-staging-01', cost: 1940.20, jobCount: 530, team: 'Frontend' },
        { runnerId: 'r-004', runnerName: 'runner-ci-heavy', cost: 1560.90, jobCount: 412, team: 'DevOps' },
        { runnerId: 'r-005', runnerName: 'runner-nightly', cost: 1200.00, jobCount: 300, team: 'QA' },
      ],
      costByTeam: [
        { name: 'Platform', value: 6200 },
        { name: 'Backend', value: 4800 },
        { name: 'Frontend', value: 4100 },
        { name: 'DevOps', value: 3320 },
      ],
      insights: [],
    };

    return of(data).pipe(delay(600));
  }
}
