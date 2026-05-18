export interface CostConfig {
  runnerId: string;
  runnerName: string;
  ratePerHour: number;
  currency: string;
}

export interface CostThreshold {
  id: string;
  metric: string;
  warnAt: number;
  criticalAt: number;
  unit: string;
}

export interface OwnershipRule {
  id: string;
  pattern: string;
  team: string;
  project?: string;
}
