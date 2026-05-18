import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { DateAggregationService } from './date-aggregation.service';

describe('DateAggregationService', () => {
  let service: DateAggregationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DateAggregationService);
  });

  it('getDateRange("last7d") returns range where to - from is approximately 7 days', () => {
    const { from, to } = service.getDateRange('last7d');
    const diffDays = (to.getTime() - from.getTime()) / 86_400_000;
    expect(diffDays).toBeGreaterThanOrEqual(6);
    expect(diffDays).toBeLessThanOrEqual(8);
  });

  it('getDateRange("last30d") from is approximately 30 days before to', () => {
    const { from, to } = service.getDateRange('last30d');
    const diffDays = (to.getTime() - from.getTime()) / 86_400_000;
    expect(diffDays).toBeGreaterThanOrEqual(29);
    expect(diffDays).toBeLessThanOrEqual(31);
  });

  it('groupByDay groups 3 items with same date into 1 group', () => {
    const date = '2024-06-01T10:00:00.000Z';
    const items = [
      { createdAt: date, name: 'a' },
      { createdAt: date, name: 'b' },
      { createdAt: date, name: 'c' },
    ];
    const groups = service.groupByDay(items, 'createdAt');
    expect(groups.size).toBe(1);
    expect(groups.get('2024-06-01')?.length).toBe(3);
  });

  it('groupByDay with items on 2 different dates produces 2 groups', () => {
    const items = [
      { createdAt: '2024-06-01T10:00:00.000Z', name: 'a' },
      { createdAt: '2024-06-01T14:00:00.000Z', name: 'b' },
      { createdAt: '2024-06-02T08:00:00.000Z', name: 'c' },
    ];
    const groups = service.groupByDay(items, 'createdAt');
    expect(groups.size).toBe(2);
  });
});
