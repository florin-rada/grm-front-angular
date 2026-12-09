import { describe, it, expect } from 'vitest';
import { DurationPipe } from './duration.pipe';

describe('DurationPipe', () => {
  const pipe = new DurationPipe();
  it('rounds fractional seconds', () => expect(pipe.transform(125.6)).toBe('2m 6s'));
  it('zero', () => expect(pipe.transform(0)).toBe('0s'));
  it('hours', () => expect(pipe.transform(3600)).toBe('1h'));
  it('null', () => expect(pipe.transform(null)).toBe('—'));
});
