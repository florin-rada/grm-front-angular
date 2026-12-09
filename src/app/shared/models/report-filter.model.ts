import { Bucket, JobStatus } from '../../core/api/api.types';

export interface ReportFilter {
  from: Date;
  to: Date;
  /** Rolling window: when set, `from`/`to` are re-resolved against the clock at query time. */
  preset?: TimePreset | null;
  bucket: Bucket;
  team_ids: number[];
  runner_ids: number[];
  project_ids: number[];
  tags: string[];
  statuses: JobStatus[];
  branches: string[];
  names: string[];
}

export type TimePreset = '24h' | '7d' | '30d' | '90d';

/** Maximum report window the backend accepts (ADR-0010). */
export const MAX_WINDOW_DAYS = 366;
