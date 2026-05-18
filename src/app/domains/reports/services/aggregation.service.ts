import { Injectable } from '@angular/core';
import { DurationBucket, StatusBreakdown } from '../models/report.model';

@Injectable({ providedIn: 'root' })
export class AggregationService {
  aggregateByStatus(statuses: string[]): StatusBreakdown[] {
    const counts = new Map<string, number>();
    for (const s of statuses) {
      counts.set(s, (counts.get(s) ?? 0) + 1);
    }
    const total = statuses.length || 1;
    return Array.from(counts.entries()).map(([status, count]) => ({
      status,
      count,
      percent: parseFloat(((count / total) * 100).toFixed(1)),
    }));
  }

  aggregateByDuration(
    durationsSeconds: number[],
    buckets: number[],
  ): DurationBucket[] {
    const labels: string[] = [];
    for (let i = 0; i < buckets.length; i++) {
      const from = buckets[i - 1] != null ? `${Math.floor(buckets[i - 1] / 60)}m` : '0';
      const to = `${Math.floor(buckets[i] / 60)}m`;
      labels.push(`${from}-${to}`);
    }
    labels.push(`${Math.floor(buckets[buckets.length - 1] / 60)}m+`);

    const counts = new Array(buckets.length + 1).fill(0) as number[];
    for (const d of durationsSeconds) {
      let placed = false;
      for (let i = 0; i < buckets.length; i++) {
        if (d < buckets[i]) {
          counts[i]++;
          placed = true;
          break;
        }
      }
      if (!placed) counts[buckets.length]++;
    }

    return labels.map((range, i) => ({ range, count: counts[i] }));
  }
}
