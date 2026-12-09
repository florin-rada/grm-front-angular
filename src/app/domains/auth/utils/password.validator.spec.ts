import { FormControl } from '@angular/forms';
import { describe, it, expect } from 'vitest';
import { strongPasswordValidator } from './password.validator';

const run = (v: string) => strongPasswordValidator(new FormControl(v));

describe('strongPasswordValidator', () => {
  it('accepts a strong password', () => expect(run('Abcdefgh1!')).toBeNull());
  it('rejects missing upper-case', () => expect(run('abcdefgh1!')).toEqual({ passwordStrength: true }));
  it('rejects missing digit/symbol', () => expect(run('Abcdefghij')).toEqual({ passwordStrength: true }));
  it('rejects short', () => expect(run('Abc1!')).toEqual({ passwordStrength: true }));
});
