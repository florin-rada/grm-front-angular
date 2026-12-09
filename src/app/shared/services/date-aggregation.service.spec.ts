import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { DateAggregationService } from './date-aggregation.service';

describe('DateAggregationService', () => {
  let service: DateAggregationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DateAggregationService);
  });

  it('labels buckets in UTC', () => {
    expect(service.bucketLabel('2026-12-09T14:00:00Z', 'hour')).toBe('2026-12-09 14:00');
    expect(service.bucketLabel('2026-12-09T00:00:00Z', 'day')).toBe('2026-12-09');
    expect(service.bucketLabel('2026-12-07T00:00:00Z', 'week')).toBe('Week of 2026-12-07');
    expect(service.bucketLabel('2026-12-01T00:00:00Z', 'month')).toBe('2026-12');
  });
});
