import { describe, it, expect } from 'vitest';
import { loginErrorMessage } from './login-errors';

describe('loginErrorMessage', () => {
  it('maps invalid_state', () =>
    expect(loginErrorMessage('invalid_state')).toBe(
      'The sign-in took too long or the link was reused. Please try again.'));
  it('maps exchange_failed', () =>
    expect(loginErrorMessage('exchange_failed')).toBe(
      'GitLab sign-in could not be completed. Please try again.'));
  it('maps gitlab_error', () =>
    expect(loginErrorMessage('gitlab_error')).toBe(
      'GitLab is not responding. Please try again later.'));
  it('maps email_conflict', () =>
    expect(loginErrorMessage('email_conflict')).toBe(
      'Your GitLab email already belongs to another account. Sign in with that account instead.'));
  it('maps internal', () =>
    expect(loginErrorMessage('internal')).toBe(
      'Something went wrong on our side. Please try again.'));
  it('falls back for unknown codes', () => {
    expect(loginErrorMessage('weird')).toBe('Sign-in failed.');
    expect(loginErrorMessage('toString')).toBe('Sign-in failed.');
  });
  it('returns null for null', () => expect(loginErrorMessage(null)).toBeNull());
});
