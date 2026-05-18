import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';
import { CostConfig, CostThreshold, OwnershipRule } from '../models/settings.model';

const MOCK_CONFIGS: CostConfig[] = [
  { runnerId: 'r-001', runnerName: 'Runner Alpha', ratePerHour: 2.5, currency: 'USD' },
  { runnerId: 'r-002', runnerName: 'Runner Beta', ratePerHour: 3.0, currency: 'USD' },
  { runnerId: 'r-003', runnerName: 'Runner Gamma', ratePerHour: 1.8, currency: 'USD' },
  { runnerId: 'r-004', runnerName: 'Runner Delta', ratePerHour: 4.2, currency: 'USD' },
  { runnerId: 'r-005', runnerName: 'Runner Epsilon', ratePerHour: 2.0, currency: 'USD' },
];

const MOCK_THRESHOLDS: CostThreshold[] = [
  { id: 't-001', metric: 'daily_cost', warnAt: 500, criticalAt: 1000, unit: 'USD' },
  { id: 't-002', metric: 'job_duration', warnAt: 1800, criticalAt: 3600, unit: 'seconds' },
  { id: 't-003', metric: 'failure_rate', warnAt: 10, criticalAt: 25, unit: '%' },
];

const MOCK_RULES: OwnershipRule[] = [
  { id: 'or-001', pattern: 'team-alpha/*', team: 'team-alpha', project: 'project-a' },
  { id: 'or-002', pattern: 'team-beta/*', team: 'team-beta', project: 'project-b' },
  { id: 'or-003', pattern: 'ci/shared/*', team: 'platform', project: undefined },
  { id: 'or-004', pattern: 'deploy/*', team: 'ops', project: 'project-c' },
];

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private configs: CostConfig[] = [...MOCK_CONFIGS];
  private thresholds: CostThreshold[] = [...MOCK_THRESHOLDS];
  private rules: OwnershipRule[] = [...MOCK_RULES];

  getCostConfigs(): Observable<CostConfig[]> {
    return of(this.configs).pipe(delay(400));
  }

  updateCostConfig(config: CostConfig): Observable<void> {
    return of(null).pipe(
      delay(300),
      map(() => {
        const idx = this.configs.findIndex((c) => c.runnerId === config.runnerId);
        if (idx >= 0) this.configs[idx] = { ...config };
      }),
    );
  }

  getCostThresholds(): Observable<CostThreshold[]> {
    return of(this.thresholds).pipe(delay(400));
  }

  updateThreshold(t: CostThreshold): Observable<void> {
    return of(null).pipe(
      delay(300),
      map(() => {
        const idx = this.thresholds.findIndex((th) => th.id === t.id);
        if (idx >= 0) this.thresholds[idx] = { ...t };
      }),
    );
  }

  getOwnershipRules(): Observable<OwnershipRule[]> {
    return of(this.rules).pipe(delay(400));
  }

  updateOwnershipRule(r: OwnershipRule): Observable<void> {
    return of(null).pipe(
      delay(300),
      map(() => {
        const idx = this.rules.findIndex((ru) => ru.id === r.id);
        if (idx >= 0) this.rules[idx] = { ...r };
      }),
    );
  }

  deleteOwnershipRule(id: string): Observable<void> {
    return of(null).pipe(
      delay(300),
      map(() => {
        this.rules = this.rules.filter((r) => r.id !== id);
      }),
    );
  }
}
