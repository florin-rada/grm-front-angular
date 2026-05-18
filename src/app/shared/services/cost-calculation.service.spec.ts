import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { CostCalculationService } from './cost-calculation.service';

describe('CostCalculationService', () => {
  let service: CostCalculationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CostCalculationService);
  });

  it('calculateJobCost(3600, 10) equals 10', () => {
    expect(service.calculateJobCost(3600, 10)).toBe(10);
  });

  it('calculateJobCost(1800, 8) equals 4', () => {
    expect(service.calculateJobCost(1800, 8)).toBe(4);
  });

  it('calculateDelta(110, 100) returns { value:10, percent:10, direction:"up" }', () => {
    const result = service.calculateDelta(110, 100);
    expect(result.value).toBe(10);
    expect(result.percent).toBe(10);
    expect(result.direction).toBe('up');
  });

  it('calculateDelta(90, 100) returns { value:-10, percent:-10, direction:"down" }', () => {
    const result = service.calculateDelta(90, 100);
    expect(result.value).toBe(-10);
    expect(result.percent).toBe(-10);
    expect(result.direction).toBe('down');
  });

  it('calculateDelta(100, 0) returns { direction:"up", percent:100 }', () => {
    const result = service.calculateDelta(100, 0);
    expect(result.direction).toBe('up');
    expect(result.percent).toBe(100);
  });

  it('detectAnomaly([100,100,100,200], 1.5) returns true', () => {
    expect(service.detectAnomaly([100, 100, 100, 200], 1.5)).toBe(true);
  });

  it('detectAnomaly([100,100,100,110], 1.5) returns false', () => {
    expect(service.detectAnomaly([100, 100, 100, 110], 1.5)).toBe(false);
  });
});
