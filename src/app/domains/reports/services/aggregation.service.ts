import { Injectable, inject } from '@angular/core';
import { Breakdown, Bucket, SeriesPoint } from '../../../core/api/api.types';
import { ChartDataPoint, ChartSeries } from '../../../shared/models/chart.model';
import { DateAggregationService } from '../../../shared/services/date-aggregation.service';
import { BubbleSeries, ReportSummary, ReportView, StatusBreakdown } from '../models/report.model';

const round1 = (n: number): number => Math.round(n * 10) / 10;

/** Presentation mapping only; every number comes from the server (ADR-0011). */
@Injectable({ providedIn: 'root' })
export class AggregationService {
  private readonly dates = inject(DateAggregationService);

  statusBreakdown(byStatus: Record<string, number>): StatusBreakdown[] {
    const entries = Object.entries(byStatus);
    const total = entries.reduce((s, [, c]) => s + c, 0);
    return entries
      .map(([status, count]) => ({ status, count, percent: total > 0 ? round1((count / total) * 100) : 0 }))
      .sort((a, b) => b.count - a.count);
  }

  toSummary(v: ReportView): ReportSummary {
    return {
      jobCount: v.totals.job_count ?? 0,
      failureRatePct: round1((v.totals.failure_rate ?? 0) * 100),
      avgDurationSeconds: v.totals.avg_duration_seconds ?? 0,
      totalDurationSeconds: v.totals.duration_seconds ?? 0,
      runnerCount: v.runner_count,
    };
  }

  volumeSeries(series: SeriesPoint[], bucket: Bucket): ChartSeries[] {
    const label = (p: SeriesPoint): string => this.dates.bucketLabel(p.bucket_start ?? '', bucket);
    return [
      { name: 'Jobs', series: series.map((p) => ({ name: label(p), value: p.job_count ?? 0 })) },
      { name: 'Failed', series: series.map((p) => ({ name: label(p), value: p.status_counts?.['failed'] ?? 0 })) },
    ];
  }

  avgDurationBars(series: SeriesPoint[], bucket: Bucket): ChartDataPoint[] {
    return series.map((p) => ({
      name: this.dates.bucketLabel(p.bucket_start ?? '', bucket),
      value: p.avg_duration_seconds ?? 0,
    }));
  }

  tagBubbles(b: Breakdown[]): BubbleSeries[] {
    return b.map((item) => {
      const name = item.label ?? item.key ?? '';
      return {
        name,
        series: [
          {
            name,
            x: item.stats?.job_count ?? 0,
            y: Math.round((item.stats?.failure_rate ?? 0) * 10_000) / 100,
            r: item.stats?.avg_duration_seconds ?? 0,
          },
        ],
      };
    });
  }
}
