import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { CostCalculationService } from './cost-calculation.service';

describe('CostCalculationService', () => {
  let service: CostCalculationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CostCalculationService);
  });

  it('sums per currency without float drift and never mixes currencies', () => {
    expect(
      service.sumMoneys([
        [{ currency: 'EUR', amount: '0.10' }],
        [
          { currency: 'EUR', amount: '0.20' },
          { currency: 'USD', amount: '1.00' },
        ],
      ]),
    ).toEqual([
      { currency: 'EUR', amount: '0.30' },
      { currency: 'USD', amount: '1.00' },
    ]);
  });

  it('sumMoneys of nothing is empty', () => {
    expect(service.sumMoneys([])).toEqual([]);
  });

  it('toCents and amountFor', () => {
    expect(service.toCents({ currency: 'EUR', amount: '12.34' })).toBe(1234);
    expect(service.amountFor([{ currency: 'EUR', amount: '12.34' }], 'EUR')).toBe(12.34);
    expect(service.amountFor([], 'EUR')).toBe(0);
  });

  it('toCents parses strings without floats', () => {
    expect(service.toCents({ currency: 'EUR', amount: '-12.05' })).toBe(-1205);
    expect(service.toCents({ currency: 'EUR', amount: '1234567890.99' })).toBe(123456789099);
    expect(service.toCents({ currency: 'EUR', amount: '3' })).toBe(300);
    expect(service.toCents({ currency: 'EUR', amount: '3.5' })).toBe(350);
  });

  it('currencies is the sorted union', () => {
    expect(
      service.currencies([{ currency: 'USD', amount: '1.00' }], [{ currency: 'EUR', amount: '1.00' }]),
    ).toEqual(['EUR', 'USD']);
  });

  it('formatMoneys', () => {
    expect(service.formatMoneys([])).toBe('—');
    expect(service.formatMoneys(null)).toBe('—');
    expect(
      service.formatMoneys([
        { currency: 'EUR', amount: '12.34' },
        { currency: 'USD', amount: '5.00' },
      ]),
    ).toBe('€12.34 · $5.00');
  });

  it('primaryCurrency picks the largest amount', () => {
    expect(
      service.primaryCurrency([
        { currency: 'EUR', amount: '1.00' },
        { currency: 'USD', amount: '9.00' },
      ]),
    ).toBe('USD');
    expect(service.primaryCurrency([])).toBeNull();
  });

  it('divide', () => {
    expect(service.divide({ currency: 'EUR', amount: '10.00' }, 4)).toEqual({
      currency: 'EUR',
      amount: '2.50',
    });
    expect(service.divide({ currency: 'EUR', amount: '10.00' }, 0)).toBeNull();
  });

  it('calculateDelta', () => {
    expect(service.calculateDelta(110, 100)).toEqual({ value: 10, percent: 10, direction: 'up' });
    expect(service.calculateDelta(90, 100).direction).toBe('down');
    expect(service.calculateDelta(100, 0).percent).toBe(100);
  });
});
