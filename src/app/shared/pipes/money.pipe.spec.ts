import { describe, it, expect } from 'vitest';
import { MoneyPipe } from './money.pipe';

describe('MoneyPipe', () => {
  const pipe = new MoneyPipe();
  it('renders dash for empty', () => {
    expect(pipe.transform(null)).toBe('—');
    expect(pipe.transform([])).toBe('—');
  });
  it('formats a Money', () => {
    expect(pipe.transform({ currency: 'EUR', amount: '3.50' })).toBe('€3.50');
  });
  it('formats lists per currency', () => {
    expect(
      pipe.transform([
        { currency: 'EUR', amount: '1.00' },
        { currency: 'USD', amount: '2.00' },
      ]),
    ).toBe('€1.00 · $2.00');
  });
});
