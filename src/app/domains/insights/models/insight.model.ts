export interface Insight {
  id: string;
  type: 'optimization' | 'anomaly' | 'warning' | 'info';
  title: string;
  description: string;
  severity: 'high' | 'medium' | 'low';
  runnerId?: string;
  team?: string;
  actionable: boolean;
  suggestedAction?: string;
  createdAt: string; // ISO string
}

export interface InsightFilter {
  type?: string;
  severity?: string;
  team?: string;
}

export interface InsightContext {
  runners?: Array<{
    id: string;
    name: string;
    status: string;
    lastJobAt: string;
  }>;
  costSeries?: number[];
}
