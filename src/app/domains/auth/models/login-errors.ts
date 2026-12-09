const MESSAGES: Record<string, string> = {
  invalid_state: 'The sign-in took too long or the link was reused. Please try again.',
  exchange_failed: 'GitLab sign-in could not be completed. Please try again.',
  gitlab_error: 'GitLab is not responding. Please try again later.',
  email_conflict:
    'Your GitLab email already belongs to another account. Sign in with that account instead.',
  internal: 'Something went wrong on our side. Please try again.',
};

export function loginErrorMessage(code: string | null): string | null {
  if (code === null) return null;
  return Object.hasOwn(MESSAGES, code) ? MESSAGES[code] : 'Sign-in failed.';
}
