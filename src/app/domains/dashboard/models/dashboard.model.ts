export interface DashboardScope {
  team_ids: number[];
  runner_ids: number[];
  tags: string[];
}

export interface KpiItem {
  label: string;
  value: string;
  tone?: 'neutral' | 'good' | 'bad';
}

export type OffenderTab =
  | 'cost-runners'
  | 'cost-projects'
  | 'cost-jobs'
  | 'failing-runners'
  | 'failing-projects';
