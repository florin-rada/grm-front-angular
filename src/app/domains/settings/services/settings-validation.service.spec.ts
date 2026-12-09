import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { SettingsValidationService } from './settings-validation.service';

describe('SettingsValidationService', () => {
  let s: SettingsValidationService;
  const DEC = 'Use a number ≥ 0 with at most 6 decimals.';
  beforeEach(() => {
    TestBed.configureTestingModule({});
    s = TestBed.inject(SettingsValidationService);
  });

  it('validates decimals', () => {
    expect(s.decimalError('1.5', true)).toBeNull();
    expect(s.decimalError('0', true)).toBeNull();
    expect(s.decimalError('1.1234567', true)).toBe(DEC);
    expect(s.decimalError('-1', true)).toBe(DEC);
    expect(s.decimalError('1234567890123', true)).toBe(DEC);
    expect(s.decimalError('', true)).toBe('Required.');
    expect(s.decimalError('', false)).toBeNull();
  });

  it('validates currency codes', () => {
    expect(s.currencyError('EUR')).toBeNull();
    expect(s.currencyError('eur')).toBe('Use a 3-letter currency code, e.g. EUR.');
    expect(s.currencyError('')).toBe('Use a 3-letter currency code, e.g. EUR.');
  });

  it('checks the scope fields required by the cost model type', () => {
    expect(s.costModelScopeErrors({ type: 'per_runner', team_id: 2, runner_id: null })).toEqual({ runner_id: 'Required.' });
    expect(s.costModelScopeErrors({ type: 'per_tag', team_id: 2, tag: '' })).toEqual({ tag: 'Required.' });
    expect(s.costModelScopeErrors({ type: 'per_team', team_id: null })).toEqual({ team_id: 'Required.' });
    expect(s.costModelScopeErrors({ type: 'per_runner' })).toEqual({ team_id: 'Required.', runner_id: 'Required.' });
    expect(s.costModelScopeErrors({ type: 'per_tag', team_id: 2, tag: 'x'.repeat(256) }).tag).toBeTruthy();
    expect(s.costModelScopeErrors({ type: 'global' })).toEqual({});
    expect(s.costModelScopeErrors({ type: 'per_team', team_id: 2 })).toEqual({});
  });

  it('offers global only to system admins', () => {
    expect(s.allowedCostModelTypes(false)).toEqual(['per_team', 'per_runner', 'per_tag']);
    expect(s.allowedCostModelTypes(true)[0]).toBe('global');
  });

  it('labels thresholds per alert rule type', () => {
    expect(s.thresholdLabel('cost_spike')).toBe('% increase');
    expect(s.thresholdLabel('high_failure_rate')).toBe('Failure %');
    expect(s.thresholdLabel('runner_inactivity')).toBe('Idle hours');
    expect(s.thresholdLabel('runner_health')).toBe('Offline hours');
  });
});
