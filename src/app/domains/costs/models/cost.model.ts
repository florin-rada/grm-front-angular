import { Delta } from '../../../shared/models/chart.model';

export interface CostEntry {
  runnerId: string;
  runnerName: string;
  team: string;
  project: string;
  jobCount: number;
  totalDurationSeconds: number;
  totalCost: number;
  date: string;
}

export interface AggregateCost {
  name: string;
  cost: number;
  delta: Delta;
}

export interface CostBreakdown {
  byTeam: AggregateCost[];
  byProject: AggregateCost[];
  byRunner: AggregateCost[];
}

export interface EfficiencyMetric {
  utilization: number;
  idleCostPercent: number;
  avgCostPerJob: number;
}

export interface ExpensiveJob {
  jobId: string;
  pipeline: string;
  project: string;
  runner: string;
  durationSeconds: number;
  cost: number;
}

export interface CostFilter {
  dateRange?: { from: Date; to: Date };
  team?: string;
  groupBy?: 'team' | 'project' | 'runner';
}
