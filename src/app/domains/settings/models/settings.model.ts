import { AlertRuleType, CostModel, CostModelType } from '../../../core/api/api.types';

/** Form value for a cost model; the scope fields that do not apply to `type` are ignored. */
export interface CostModelForm {
  type: CostModelType;
  team_id?: number | null;
  runner_id?: number | null;
  tag?: string | null;
  rate?: string;
  currency?: string;
}

export interface AlertRuleForm {
  type: AlertRuleType;
  team_id: number | null;
  /** Decimal text; empty means "no threshold". */
  threshold: string;
  enabled: boolean;
}

/** Write-only: this value only lives in the form and is sent once. */
export interface PatForm {
  instance_url: string;
  token: string;
}

export const COST_MODEL_TYPE_LABELS: Record<CostModelType, string> = {
  global: 'Global',
  per_team: 'Per team',
  per_runner: 'Per runner',
  per_tag: 'Per tag',
};

export const ALERT_RULE_TYPE_LABELS: Record<AlertRuleType, string> = {
  cost_spike: 'Cost spike',
  high_failure_rate: 'High failure rate',
  runner_inactivity: 'Runner inactivity',
  runner_health: 'Runner health',
};

/** Human readable scope of a cost model: team name, runner name, tag or "Global". */
export function costModelScope(
  m: CostModel,
  teamNames: Readonly<Record<number, string>>,
  runnerNames: Readonly<Record<number, string>>,
): string {
  const team = m.team_id != null ? (teamNames[m.team_id] ?? `Team #${m.team_id}`) : '';
  switch (m.type) {
    case 'global':
      return 'Global';
    case 'per_team':
      return team;
    case 'per_runner':
      return m.runner_id != null ? (runnerNames[m.runner_id] ?? `Runner #${m.runner_id}`) : team;
    case 'per_tag':
      return `${m.tag ?? ''} (${team})`;
    default:
      return '';
  }
}
