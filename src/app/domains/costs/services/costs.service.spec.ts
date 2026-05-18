import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { CostsService } from './costs.service';
import { CostCalculationService } from '../../../shared/services/cost-calculation.service';
import { DateAggregationService } from '../../../shared/services/date-aggregation.service';

describe('CostsService', () => {
  let service: CostsService;

  beforeEach(() => {
    const mockCostCalc = {
      calculateJobCost: vi.fn(),
      calculateRunnerCost: vi.fn(),
      calculateDelta: vi.fn(),
      detectAnomaly: vi.fn(),
    };

    const mockDateAggregation = {
      getDateRange: vi.fn(),
      groupByDay: vi.fn(),
      groupByWeek: vi.fn(),
      groupByMonth: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        CostsService,
        { provide: CostCalculationService, useValue: mockCostCalc },
        { provide: DateAggregationService, useValue: mockDateAggregation },
      ],
    });

    service = TestBed.inject(CostsService);
  });

  it('getCostBreakdown() returns object with byTeam, byProject, byRunner arrays (each non-empty)', async () => {
    const result = await firstValueFrom(service.getCostBreakdown());
    expect(Array.isArray(result.byTeam)).toBe(true);
    expect(result.byTeam.length).toBeGreaterThan(0);
    expect(Array.isArray(result.byProject)).toBe(true);
    expect(result.byProject.length).toBeGreaterThan(0);
    expect(Array.isArray(result.byRunner)).toBe(true);
    expect(result.byRunner.length).toBeGreaterThan(0);
  });

  it('getEfficiencyMetrics() returns object with utilization between 0 and 100', async () => {
    const result = await firstValueFrom(service.getEfficiencyMetrics());
    expect(result.utilization).toBeGreaterThanOrEqual(0);
    expect(result.utilization).toBeLessThanOrEqual(100);
  });

  it('getExpensiveJobs(5) returns array of length <= 5', async () => {
    const result = await firstValueFrom(service.getExpensiveJobs(5));
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeLessThanOrEqual(5);
  });
});
