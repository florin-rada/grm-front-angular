import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ApiError } from '../../core/api/api-error';
import { AuthService } from '../../core/services/auth.service';
import { CallbackPageComponent } from './pages/callback-page/callback-page.component';
import { LoginPageComponent } from './pages/login-page/login-page.component';
import { RegisterPageComponent } from './pages/register-page/register-page.component';

function setup(query: Record<string, string>, auth: Partial<Record<keyof AuthService, unknown>>) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: { consumeReturnUrl: () => '/costs', rememberReturnUrl: () => undefined, ...auth } },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } },
    ],
  });
  const router = TestBed.inject(Router);
  vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  vi.spyOn(router, 'navigate').mockResolvedValue(true);
  return router;
}

function setInput(el: HTMLElement, selector: string, value: string): void {
  const input = el.querySelector(selector) as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

describe('LoginPage', () => {
  it('shows the login_error message', async () => {
    setup({ login_error: 'email_conflict' }, {});
    const f = TestBed.createComponent(LoginPageComponent);
    await f.whenStable();
    expect(f.nativeElement.querySelector('[role=alert]').textContent).toContain(
      'Your GitLab email already belongs to another account. Sign in with that account instead.');
  });

  it('remembers the returnUrl for every sign-in path and clears it when absent', async () => {
    const rememberReturnUrl = vi.fn();
    setup({ returnUrl: '/costs' }, { rememberReturnUrl });
    TestBed.createComponent(LoginPageComponent);
    expect(rememberReturnUrl).toHaveBeenCalledWith('/costs');
  });

  it('passes null to rememberReturnUrl when there is no returnUrl', () => {
    const rememberReturnUrl = vi.fn();
    setup({}, { rememberReturnUrl });
    TestBed.createComponent(LoginPageComponent);
    expect(rememberReturnUrl).toHaveBeenCalledWith(null);
  });

  async function submit(auth: Observable<void>) {
    const loginWithKeycloak = vi.fn().mockReturnValue(auth);
    const router = setup({}, { loginWithKeycloak });
    const f = TestBed.createComponent(LoginPageComponent);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    setInput(el, '#login-username', 'u');
    setInput(el, '#login-password', 'p');
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await f.whenStable();
    return { el, router, loginWithKeycloak };
  }

  it('keycloak submit logs in then navigates to the return url', async () => {
    const { router, loginWithKeycloak } = await submit(of(void 0));
    expect(loginWithKeycloak).toHaveBeenCalledTimes(1);
    expect(loginWithKeycloak).toHaveBeenCalledWith({ username: 'u', password: 'p' });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/costs');
  });

  it('keycloak 404 shows the not-enabled message', async () => {
    const { el } = await submit(throwError(() => new ApiError(404, 'not_found', 'nf')));
    expect(el.querySelector('[role=alert]')?.textContent).toContain(
      'Username/password sign-in is not enabled on this server.');
  });

  it('keycloak 401 shows the wrong-credentials message', async () => {
    const { el } = await submit(throwError(() => new ApiError(401, 'unauthorized', 'nope')));
    expect(el.querySelector('[role=alert]')?.textContent).toContain('Wrong username or password.');
  });
});

describe('RegisterPage', () => {
  let register: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    register = vi.fn().mockReturnValue(of(void 0));
  });

  function fill(el: HTMLElement, password: string) {
    setInput(el, '#reg-first', 'A');
    setInput(el, '#reg-last', 'B');
    setInput(el, '#reg-email', 'a@b.co');
    setInput(el, '#reg-password', password);
  }

  it('weak password disables submit and shows the rule', async () => {
    setup({}, { register });
    const f = TestBed.createComponent(RegisterPageComponent);
    await f.whenStable();
    fill(f.nativeElement, 'weak');
    f.detectChanges();
    await f.whenStable();
    const btn = f.nativeElement.querySelector('button[type=submit]') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(f.nativeElement.textContent).toContain('At least 10 characters');
  });

  it('success navigates to login with registered=1', async () => {
    const router = setup({}, { register });
    const f = TestBed.createComponent(RegisterPageComponent);
    await f.whenStable();
    fill(f.nativeElement, 'Abcdefgh1!');
    (f.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await f.whenStable();
    expect(register).toHaveBeenCalledWith({
      first_name: 'A', last_name: 'B', email: 'a@b.co', password: 'Abcdefgh1!',
    });
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { registered: 1 } });
  });
});

describe('CallbackPage', () => {
  it('refreshes the session and navigates to the return url', async () => {
    const completeLogin = vi.fn().mockReturnValue(of(true));
    const router = setup({}, { completeLogin });
    const f = TestBed.createComponent(CallbackPageComponent);
    await f.whenStable();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/costs');
  });

  it('login_error shows the message and skips the session refresh', async () => {
    const completeLogin = vi.fn();
    setup({ login_error: 'invalid_state' }, { completeLogin });
    const f = TestBed.createComponent(CallbackPageComponent);
    await f.whenStable();
    expect(completeLogin).not.toHaveBeenCalled();
    expect(f.nativeElement.querySelector('[role=alert]').textContent).toContain(
      'The sign-in took too long or the link was reused. Please try again.');
  });
});
