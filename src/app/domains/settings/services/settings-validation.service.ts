import { Injectable } from '@angular/core';
import { AlertRuleType, CostModelType } from '../../../core/api/api.types';
import { CostModelForm } from '../models/settings.model';

const DECIMAL = /^\d{1,12}(\.\d{1,6})?$/;
const CURRENCY = /^[A-Z]{3}$/;
const MAX_TAG = 255;

@Injectable({ providedIn: 'root' })
export class SettingsValidationService {
  decimalError(v: string, required: boolean): string | null {
    const value = v.trim();
    if (value === '') return required ? 'Required.' : null;
    return DECIMAL.test(value) && Number(value) < 1e12 ? null : 'Use a number ≥ 0 with at most 6 decimals.';
  }

  currencyError(v: string): string | null {
    return CURRENCY.test(v) ? null : 'Use a 3-letter currency code, e.g. EUR.';
  }

  costModelScopeErrors(
    f: Pick<CostModelForm, 'type'> & Partial<CostModelForm>,
  ): Partial<Record<'team_id' | 'runner_id' | 'tag', string>> {
    const errors: Partial<Record<'team_id' | 'runner_id' | 'tag', string>> = {};
    if (f.type === 'global') return errors;
    if (f.team_id == null) errors.team_id = 'Required.';
    if (f.type === 'per_runner' && f.runner_id == null) errors.runner_id = 'Required.';
    if (f.type === 'per_tag') {
      const tag = (f.tag ?? '').trim();
      if (tag.length === 0) errors.tag = 'Required.';
      else if (tag.length > MAX_TAG) errors.tag = 'Use at most 255 characters.';
    }
    return errors;
  }

  allowedCostModelTypes(isSystemAdmin: boolean): CostModelType[] {
    const scoped: CostModelType[] = ['per_team', 'per_runner', 'per_tag'];
    return isSystemAdmin ? ['global', ...scoped] : scoped;
  }

  thresholdLabel(t: AlertRuleType): string {
    switch (t) {
      case 'cost_spike':
        return '% increase';
      case 'high_failure_rate':
        return 'Failure %';
      case 'runner_inactivity':
        return 'Idle hours';
      case 'runner_health':
        return 'Offline hours';
    }
  }
}
