import { Injectable, inject } from '@angular/core';
import { Insight, InsightContext } from '../models/insight.model';
import { CostCalculationService } from '../../../shared/services/cost-calculation.service';

@Injectable({ providedIn: 'root' })
export class InsightsEngineService {
  private readonly costCalc = inject(CostCalculationService);

  /** Pure computation — no side effects, no HTTP. */
  generateInsights(context: InsightContext): Insight[] {
    const insights: Insight[] = [];
    const now = Date.now();

    // Rule 1: idle runners silent for >24h
    if (context.runners) {
      for (const runner of context.runners) {
        if (runner.status === 'idle') {
          const lastJob = new Date(runner.lastJobAt).getTime();
          const hoursIdle = (now - lastJob) / 3_600_000;
          if (hoursIdle > 24) {
            insights.push({
              id: crypto.randomUUID(),
              type: 'optimization',
              title: 'Idle runner detected',
              description: `Runner "${runner.name}" has been idle for over 24 hours. Consider pausing or decommissioning it to reduce costs.`,
              severity: 'medium',
              runnerId: runner.id,
              actionable: true,
              suggestedAction: 'Pause the runner',
              createdAt: new Date().toISOString(),
            });
          }
        }
      }
    }

    // Rule 2: cost anomaly
    if (context.costSeries && context.costSeries.length > 0) {
      if (this.costCalc.detectAnomaly(context.costSeries, 1.5)) {
        insights.push({
          id: crypto.randomUUID(),
          type: 'anomaly',
          title: 'Unusual cost spike detected',
          description:
            'Recent costs are significantly above the historical average. Review recent pipeline activity for unexpected usage.',
          severity: 'high',
          actionable: true,
          suggestedAction: 'Review recent jobs and pipeline triggers',
          createdAt: new Date().toISOString(),
        });
      }
    }

    // Fallback: return 3 hardcoded mock insights if context produced nothing
    if (insights.length === 0) {
      return [
        {
          id: 'mock-insight-1',
          type: 'optimization',
          title: 'Consolidate low-utilization runners',
          description:
            'Three runners in team-a have utilization below 10%. Consolidating them could reduce monthly costs by ~$320.',
          severity: 'medium',
          team: 'team-a',
          actionable: true,
          suggestedAction: 'Reduce runner pool from 5 to 2',
          createdAt: new Date(now - 3_600_000).toISOString(),
        },
        {
          id: 'mock-insight-2',
          type: 'warning',
          title: 'Cost threshold approaching',
          description: 'Project "frontend-ci" is at 87% of its monthly cost threshold.',
          severity: 'high',
          actionable: false,
          createdAt: new Date(now - 7_200_000).toISOString(),
        },
        {
          id: 'mock-insight-3',
          type: 'info',
          title: 'New runner version available',
          description: 'GitLab Runner 17.1 is available. Upgrading may improve performance.',
          severity: 'low',
          actionable: true,
          suggestedAction: 'Schedule runner upgrade',
          createdAt: new Date(now - 86_400_000).toISOString(),
        },
      ];
    }

    return insights;
  }
}
