import { Money } from '../../../core/api/api.types';

export interface EfficiencyMetric {
  avgUtilizationPct: number | null;
  costPerJob: Money[];
  pricedJobs: number;
  unpricedJobs: number;
  unpricedSharePct: number;
}
