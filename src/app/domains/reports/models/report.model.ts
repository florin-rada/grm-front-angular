import { Breakdown, SeriesPoint, Stats } from '../../../core/api/api.types';

export type ReportScope =
  | { kind: 'all' }
  | { kind: 'team'; id: number }
  | { kind: 'runner'; id: number }
  | { kind: 'project'; id: number };

export type ReportScopeKind = ReportScope['kind'];

/** One normalised shape for the summary and the three scoped reports. */
export interface ReportView {
  label: string;
  totals: Stats;
  series: SeriesPoint[];
  by_status: Record<string, number>;
  by_runner: Breakdown[] | null;
  runner_count: number | null;
}

export interface StatusBreakdown {
  status: string;
  count: number;
  percent: number;
}

export interface ReportSummary {
  jobCount: number;
  failureRatePct: number;
  avgDurationSeconds: number;
  totalDurationSeconds: number;
  runnerCount: number | null;
}

/** ngx-charts bubble chart data. */
export interface BubblePoint {
  name: string;
  x: number;
  y: number;
  r: number;
}

export interface BubbleSeries {
  name: string;
  series: BubblePoint[];
}
