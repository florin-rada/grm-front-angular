export interface ReportFilter {
  dateRange?: { from: Date; to: Date };
  team?: string;
  project?: string;
  status?: string;
}

export interface StatusBreakdown {
  status: string;
  count: number;
  percent: number;
}

export interface DurationBucket {
  range: string;
  count: number;
}

export interface CorrelationPoint {
  x: number;
  y: number;
  label: string;
}

export interface ReportSummary {
  totalJobs: number;
  successRate: number;
  avgDurationSeconds: number;
  totalCost: number;
}
