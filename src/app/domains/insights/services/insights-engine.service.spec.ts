import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { InsightsEngineService } from './insights-engine.service';
import { Insight } from '../../../core/api/api.types';
import { InsightView } from '../models/insight-view.model';

describe('InsightsEngineService', () => {
  let service: InsightsEngineService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(InsightsEngineService);
  });

  it('phrases high_failure_rate', () => {
    expect(
      service.present({
        type: 'high_failure_rate',
        severity: 'critical',
        details: { value: 42.5, failed: 17, finished: 40 },
      }),
    ).toEqual({
      title: 'High failure rate',
      why: '42.5% of finished jobs failed (17/40).',
      action: 'Review the recent failed jobs on this runner.',
      severityRank: 0,
    });
  });

  it('phrases cost_spike', () => {
    const p = service.present({
      type: 'cost_spike',
      severity: 'warning',
      details: { value: 80, previous: '10.00', current: '18.00', currency: 'EUR' },
    });
    expect(p.why).toBe('Cost rose 80% (10.00 → 18.00 EUR).');
    expect(p.severityRank).toBe(1);
  });

  it('phrases idle', () => {
    const p = service.present({ type: 'idle', severity: 'info', details: { value: 72 } });
    expect(p.why.startsWith('No jobs for 72 h')).toBe(true);
    expect(p.severityRank).toBe(2);
  });

  it('phrases the other types', () => {
    expect(service.present({ type: 'zombie', severity: 'warning', details: { value: 5 } })).toMatchObject({
      title: 'Unreachable runner',
      why: 'Offline for 5 h but still registered.',
      action: 'Check the runner host, or unregister it.',
    });
    expect(service.present({ type: 'underutilized', severity: 'info', details: { value: 2 } })).toMatchObject({
      title: 'Underutilized runner',
      why: 'Only 2 jobs in the window.',
      action: 'Move workloads onto fewer runners.',
    });
    expect(service.present({ type: 'sync_failure', severity: 'critical' })).toMatchObject({
      title: 'Sync failing',
      why: 'Jobs are no longer synchronized from GitLab.',
      action: "Check the sync user's GitLab credentials.",
    });
  });

  it('renders missing detail keys as ?', () => {
    expect(service.present({ type: 'idle', severity: 'info' }).why).toBe(
      'No jobs for ? h — it may be costing money while doing nothing.',
    );
    expect(service.present({ type: 'cost_spike', severity: 'info', details: {} }).why).toBe(
      'Cost rose ?% (? → ? ?).',
    );
  });

  it('sorts by severity then newest first', () => {
    const mk = (id: number, severity: Insight['severity'], detected_at: string): InsightView => {
      const insight: Insight = { id, type: 'idle', severity, detected_at };
      return { insight, view: service.present(insight) };
    };
    const infoNew = mk(1, 'info', '2026-12-09T10:00:00Z');
    const critOld = mk(2, 'critical', '2026-12-01T10:00:00Z');
    const warn = mk(3, 'warning', '2026-12-05T10:00:00Z');
    const critNewer = mk(4, 'critical', '2026-12-08T10:00:00Z');
    expect(service.sort([infoNew, critOld, warn, critNewer]).map((v) => v.insight.id)).toEqual([4, 2, 3, 1]);
  });
});
