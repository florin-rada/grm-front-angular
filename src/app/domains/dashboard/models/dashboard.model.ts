import { ChartSeries, ChartDataPoint } from '../../../shared/models/chart.model';
import { Insight } from '../../insights/models/insight.model';

export interface KpiSummary {
  totalRunners: number;
  activeRunners: number;
  totalCostMtd: number;
  avgJobDurationSeconds: number;
}

export interface TopOffender {
  runnerId: string;
  runnerName: string;
  cost: number;
  jobCount: number;
  team: string;
}

export interface DashboardData {
  kpis: KpiSummary;
  costTrend: ChartSeries[];
  topOffenders: TopOffender[];
  costByTeam: ChartDataPoint[];
  insights: Insight[];
}
