import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { firstValueFrom, of } from 'rxjs';
import { DashboardService } from './dashboard.service';
import { CostCalculationService } from '../../../shared/services/cost-calculation.service';
import { InsightsService } from '../../insights/services/insights.service';

describe('DashboardService', () => {
  let service: DashboardService;

  beforeEach(() => {
    const mockCostCalc = {
      calculateJobCost: vi.fn(),
      calculateRunnerCost: vi.fn(),
      calculateDelta: vi.fn(),
      detectAnomaly: vi.fn(),
    };

    const mockInsightsService = {
      getInsights: vi.fn().mockReturnValue(of([])),
      dismissInsight: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        DashboardService,
        { provide: CostCalculationService, useValue: mockCostCalc },
        { provide: InsightsService, useValue: mockInsightsService },
      ],
    });

    service = TestBed.inject(DashboardService);
  });

  it('getDashboardData() completes and returns object with keys: kpis, costTrend, topOffenders, insights', async () => {
    const data = await firstValueFrom(service.getDashboardData());
    expect(data).toHaveProperty('kpis');
    expect(data).toHaveProperty('costTrend');
    expect(data).toHaveProperty('topOffenders');
    expect(data).toHaveProperty('insights');
  });

  it('kpis.totalRunners is a positive number', async () => {
    const data = await firstValueFrom(service.getDashboardData());
    expect(data.kpis.totalRunners).toBeGreaterThan(0);
  });

  it('costTrend is an array with at least one element', async () => {
    const data = await firstValueFrom(service.getDashboardData());
    expect(Array.isArray(data.costTrend)).toBe(true);
    expect(data.costTrend.length).toBeGreaterThanOrEqual(1);
  });
});
