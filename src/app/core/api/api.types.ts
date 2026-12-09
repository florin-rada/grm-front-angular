/**
 * DTOs mirroring grm-back openapi.yaml `components/schemas` verbatim
 * (snake_case, same names). Fields not marked required in the schema are optional.
 */

export type ErrorCode =
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'validation_failed'
  | 'gitlab_credentials_missing'
  | 'gitlab_error'
  | 'keycloak_error'
  | 'internal';

export type Currency = string;
export interface Money {
  currency: Currency;
  amount: string;
}

export interface User {
  id?: number;
  email?: string;
  username?: string;
  full_name?: string;
  is_admin?: boolean;
  gitlab_user_id?: number;
  created_at?: string;
  updated_at?: string;
}
export interface GitlabStatus {
  has_oauth?: boolean;
  has_pat?: boolean;
  instance_url?: string;
  pat_instance_url?: string;
}
export interface MeResponse {
  user: User;
  gitlab: GitlabStatus;
}

export type TeamRole = 'member' | 'admin' | 'owner';
export interface Team {
  id?: number;
  name?: string;
  description?: string;
  owner_id?: number;
  is_personal?: boolean;
  created_at?: string;
  updated_at?: string;
}
export interface TeamInput {
  name: string;
  description?: string;
}
export interface TeamSummary {
  team?: Team;
  role?: TeamRole;
  member_count?: number;
  runner_count?: number;
}
export interface TeamWithRole {
  team?: Team;
  role?: TeamRole;
}
export interface Member {
  user_id?: number;
  email?: string;
  username?: string;
  full_name?: string;
  role?: TeamRole;
}
export interface SharingInput {
  is_shared: boolean;
}
export interface Assignment {
  team_id?: number;
  runner_id?: number;
  is_shared?: boolean;
}
export interface TeamRunner {
  runner?: Runner;
  is_shared?: boolean;
  assigned_at?: string;
}

export interface Runner {
  id?: number;
  instance_url?: string;
  gitlab_runner_id?: number;
  description?: string;
  active?: boolean;
  paused?: boolean;
  online?: boolean;
  status?: string;
  runner_type?: string;
  run_untagged?: boolean;
  gitlab_is_shared?: boolean;
  platform?: string;
  locked?: boolean;
  maximum_timeout?: number;
  contacted_at?: string | null;
  max_concurrent?: number;
  sync_active?: boolean;
  sync_user_id?: number | null;
  registered_by?: number;
  last_job_id?: number | null;
  last_synced_at?: string | null;
  created_at?: string;
  updated_at?: string;
  tags?: string[];
}
export interface RunnerTeamRef {
  id?: number;
  name?: string;
  is_shared?: boolean;
}
export type RunnerView = Runner & { teams?: RunnerTeamRef[] };
export interface RunnerUpdate {
  description?: string;
  paused?: boolean;
  tags?: string[];
  run_untagged?: boolean;
  maximum_timeout?: number;
  locked?: boolean;
  sync_active?: boolean;
}
export interface GitlabRunner {
  id?: number;
  description?: string;
  name?: string;
  paused?: boolean;
  active?: boolean;
  is_shared?: boolean;
  runner_type?: string;
  online?: boolean;
  status?: string;
  registered_runner_id?: number | null;
}

export type JobStatus =
  | 'created'
  | 'pending'
  | 'running'
  | 'waiting_for_resource'
  | 'preparing'
  | 'scheduled'
  | 'success'
  | 'failed'
  | 'canceled'
  | 'skipped'
  | 'manual';
export const JOB_STATUSES: readonly JobStatus[] = [
  'created',
  'pending',
  'running',
  'waiting_for_resource',
  'preparing',
  'scheduled',
  'success',
  'failed',
  'canceled',
  'skipped',
  'manual',
];
export interface Job {
  id?: number;
  runner_id?: number;
  gitlab_job_id?: number;
  project_id?: number | null;
  pipeline_id?: number | null;
  name?: string;
  stage?: string;
  status?: JobStatus;
  branch?: string;
  web_url?: string;
  created_at?: string;
  started_at?: string | null;
  finished_at?: string | null;
  duration?: number;
  queued_duration?: number;
  synced_at?: string;
}
export interface Pipeline {
  id?: number;
  instance_url?: string;
  gitlab_pipeline_id?: number;
  project_id?: number | null;
  iid?: number;
  ref?: string;
  status?: string;
  web_url?: string;
  created_at?: string | null;
  updated_at?: string | null;
}
export interface Project {
  id?: number;
  instance_url?: string;
  gitlab_project_id?: number;
  name?: string;
  path_with_namespace?: string;
  web_url?: string;
}
export interface PipelineDetail {
  pipeline: Pipeline;
  project?: Project | null;
  jobs: Job[];
}

export interface Stats {
  job_count?: number;
  duration_seconds?: number;
  avg_duration_seconds?: number;
  status_counts?: Record<string, number>;
  failure_rate?: number;
}
export type SeriesPoint = { bucket_start?: string } & Stats;
export interface Breakdown {
  key?: string;
  id?: number;
  label?: string;
  stats?: Stats;
}
export interface SummaryReport {
  runner_count?: number;
  totals?: Stats;
  series?: SeriesPoint[];
  by_status?: Record<string, number>;
}
export interface RunnerReport {
  runner?: Runner;
  totals?: Stats;
  series?: SeriesPoint[];
}
export interface TeamReport {
  team?: Team;
  totals?: Stats;
  series?: SeriesPoint[];
  by_runner?: Breakdown[];
}
export interface ProjectReport {
  project?: Project;
  totals?: Stats;
  series?: SeriesPoint[];
  by_runner?: Breakdown[];
}
export interface TagsReport {
  by_tag?: Breakdown[];
}

export type Bucket = 'hour' | 'day' | 'week' | 'month';
export type CostGroupBy = 'runner' | 'team' | 'project' | 'tag' | 'none';

export type CostModelType = 'global' | 'per_team' | 'per_runner' | 'per_tag';
export interface CostModel {
  id?: number;
  type?: CostModelType;
  team_id?: number | null;
  runner_id?: number | null;
  tag?: string | null;
  rate?: string;
  currency?: Currency;
  created_by?: number;
  created_at?: string;
  updated_at?: string;
}
export interface CostModelCreate {
  type: CostModelType;
  team_id?: number | null;
  runner_id?: number | null;
  tag?: string | null;
  rate: number | string;
  currency: Currency;
}
export interface CostModelUpdate {
  rate: string;
  currency: string;
}
export interface CostReportGroup {
  key?: string;
  id?: number;
  label?: string;
  costs?: Money[];
  job_count?: number;
  duration_seconds?: number;
  unpriced_jobs?: number;
}
export interface CostReport {
  totals?: Money[];
  unpriced_jobs?: number;
  groups?: CostReportGroup[];
}
export interface TrendPoint {
  bucket_start?: string;
  costs?: Money[];
}
export interface JobCost {
  job?: Job;
  cost?: Money;
}
export interface RunnerCost {
  runner_id?: number;
  description?: string;
  cost?: Money;
  job_count?: number;
}
export interface Anomaly {
  day?: string;
  currency?: Currency;
  cost?: Money;
  baseline_mean?: Money;
  pct_above?: number;
}

export type InsightType =
  | 'idle'
  | 'zombie'
  | 'underutilized'
  | 'high_failure_rate'
  | 'cost_spike'
  | 'sync_failure';
export const INSIGHT_TYPES: readonly InsightType[] = [
  'idle',
  'zombie',
  'underutilized',
  'high_failure_rate',
  'cost_spike',
  'sync_failure',
];
export type InsightSeverity = 'info' | 'warning' | 'critical';
export const INSIGHT_SEVERITIES: readonly InsightSeverity[] = ['info', 'warning', 'critical'];
export interface Insight {
  id?: number;
  runner_id?: number;
  type?: InsightType;
  severity?: InsightSeverity;
  description?: string;
  details?: { value?: number; [key: string]: unknown };
  detected_at?: string;
  last_seen_at?: string;
  resolved_at?: string | null;
  resolved_by?: number | null;
  resolution?: 'auto' | 'manual' | null;
}

export type AlertRuleType = 'cost_spike' | 'runner_health' | 'runner_inactivity' | 'high_failure_rate';
export const ALERT_RULE_TYPES: readonly AlertRuleType[] = [
  'cost_spike',
  'runner_health',
  'runner_inactivity',
  'high_failure_rate',
];
export interface AlertRule {
  id?: number;
  user_id?: number;
  team_id?: number | null;
  type?: AlertRuleType;
  threshold?: string | null;
  channel?: 'email';
  enabled?: boolean;
  created_at?: string;
  updated_at?: string;
}
export interface AlertRuleCreate {
  type: AlertRuleType;
  team_id?: number | null;
  threshold?: number | string | null;
  enabled?: boolean;
}
export interface AlertRuleUpdate {
  enabled: boolean;
  team_id?: number | null;
  threshold?: number | string | null;
}

export interface Overview {
  total_runners: number;
  active_runners: number;
  running_jobs: number;
  pending_jobs: number;
  failures_24h: number;
  recent_failures: Job[];
  cost_today: Money[];
  open_insights?: { info?: number; warning?: number; critical?: number };
}
export interface Utilization {
  runner_id?: number;
  description?: string;
  max_concurrent?: number;
  busy_seconds?: number;
  capacity_seconds?: number;
  utilization_pct?: number;
}
export interface UtilizationReport {
  window_seconds: number;
  runners: Utilization[];
}
export interface Offender {
  id?: number;
  label?: string;
  cost?: Money;
  failure_rate?: number;
  job_count?: number;
}
export interface TopOffenders {
  by_cost?: {
    runners?: Record<string, Offender[]>;
    projects?: Record<string, Offender[]>;
    jobs?: Record<string, JobCost[]>;
  };
  by_failure_rate?: {
    runners?: Offender[];
    projects?: Offender[];
  };
}

export interface ExportJobRow {
  id?: number;
  gitlab_job_id?: number;
  runner_id?: number;
  runner_description?: string;
  project?: string;
  gitlab_pipeline_id?: number | null;
  name?: string;
  stage?: string;
  status?: string;
  branch?: string;
  created_at?: string;
  started_at?: string | null;
  finished_at?: string | null;
  duration_seconds?: number;
  queued_duration_seconds?: number;
  web_url?: string;
}

/** Request bodies. */
export interface RegisterRunnerInput {
  gitlab_runner_id: number;
  team_id?: number | null;
  is_shared?: boolean;
}
export interface AddMemberInput {
  email: string;
  role: 'member' | 'admin';
}
export interface KeycloakLoginInput {
  username: string;
  password: string;
}
export interface KeycloakRegisterInput {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}
export interface PatInput {
  instance_url: string;
  token: string;
}

/** Client-side pagination shapes (mapped from `{data, meta}`). */
export interface Page<T> {
  items: T[];
  page: number;
  per_page: number;
  total: number;
}
export interface PageRequest {
  page: number;
  per_page: number;
}
export const DEFAULT_PAGE: PageRequest = { page: 1, per_page: 25 };
