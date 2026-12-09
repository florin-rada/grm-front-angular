import { Insight, InsightSeverity, InsightType } from '../../../core/api/api.types';

export type InsightStatusFilter = 'open' | 'resolved' | 'all';

export interface InsightQuery {
  status: InsightStatusFilter;
  types: InsightType[];
  severities: InsightSeverity[];
  runner_ids: number[];
}

export interface InsightPresentation {
  title: string;
  why: string;
  action: string;
  /** critical = 0, warning = 1, info = 2 */
  severityRank: 0 | 1 | 2;
}

export interface InsightView {
  insight: Insight;
  view: InsightPresentation;
}
