import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import {
  CorrelationPoint,
  DurationBucket,
  ReportSummary,
  StatusBreakdown,
} from '../models/report.model';

@Injectable({ providedIn: 'root' })
export class ReportsService {

  getStatusBreakdown(): Observable<StatusBreakdown[]> {
    return of([
      { status: 'success', count: 3210, percent: 82 },
      { status: 'failed', count: 450, percent: 11.5 },
      { status: 'cancelled', count: 260, percent: 6.5 },
    ]).pipe(delay(500));
  }

  getDurationHistogram(): Observable<DurationBucket[]> {
    return of([
      { range: '0-1m', count: 820 },
      { range: '1-5m', count: 1450 },
      { range: '5-15m', count: 980 },
      { range: '15-30m', count: 410 },
      { range: '30m+', count: 260 },
    ]).pipe(delay(500));
  }

  getCorrelationData(): Observable<CorrelationPoint[]> {
    const points: CorrelationPoint[] = Array.from({ length: 20 }, (_, i) => ({
      x: Math.floor(Math.random() * 3600),
      y: parseFloat((Math.random() * 50).toFixed(2)),
      label: `Pipeline ${i + 1}`,
    }));
    return of(points).pipe(delay(500));
  }

  getReportSummary(): Observable<ReportSummary> {
    return of({
      totalJobs: 3920,
      successRate: 82,
      avgDurationSeconds: 195,
      totalCost: 24500,
    }).pipe(delay(300));
  }
}
