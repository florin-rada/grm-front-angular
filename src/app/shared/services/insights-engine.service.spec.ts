import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { InsightsEngineService } from './insights-engine.service';

describe('InsightsEngineService', () => {
  let service: InsightsEngineService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(InsightsEngineService);
  });

  const idleRunner = {
    id: 'r1',
    name: 'runner-1',
    status: 'idle',
    lastJobAt: new Date(Date.now() - 25 * 3_600_000).toISOString(),
  };

  it('idle runner (lastJobAt > 25h ago, status="idle") produces at least 1 optimization insight', () => {
    const insights = service.generateInsights({ runners: [idleRunner] });
    const optimizations = insights.filter((i) => i.type === 'optimization');
    expect(optimizations.length).toBeGreaterThanOrEqual(1);
  });

  it('runner with status="active" produces 0 optimization insights from idle rule', () => {
    const activeRunner = { ...idleRunner, status: 'active' };
    const insights = service.generateInsights({ runners: [activeRunner] });
    // Active runner does not trigger idle rule — but fallback mock insights may still be present.
    // Verify none of the insights have the idle-runner title triggered by an active runner.
    const idleInsights = insights.filter(
      (i) => i.type === 'optimization' && i.runnerId === activeRunner.id,
    );
    expect(idleInsights.length).toBe(0);
  });

  it('cost series [100,100,100,300] with threshold 1.5 produces at least 1 anomaly insight', () => {
    const insights = service.generateInsights({ costSeries: [100, 100, 100, 300] });
    const anomalies = insights.filter((i) => i.type === 'anomaly');
    expect(anomalies.length).toBeGreaterThanOrEqual(1);
  });

  it('empty context {} returns the 3 fallback mock insights', () => {
    const insights = service.generateInsights({});
    expect(insights.length).toBe(3);
  });
});
