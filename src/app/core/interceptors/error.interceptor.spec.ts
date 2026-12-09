import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { errorInterceptor } from './error.interceptor';
import { NotificationService } from '../services/notification.service';
import { SessionStore } from '../services/session.store';
import { ApiError } from '../api/api-error';
import { SKIP_AUTH_REDIRECT } from '../api/http-context';

describe('errorInterceptor', () => {
  let http: HttpTestingController;
  let client: HttpClient;
  let session: SessionStore;
  let notification: { error: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn>; url: string; events: Subject<unknown> };

  beforeEach(() => {
    notification = { error: vi.fn() };
    router = { navigate: vi.fn(), url: '/runners', events: new Subject() };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: NotificationService, useValue: notification },
        { provide: Router, useValue: router },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    session = TestBed.inject(SessionStore);
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  const fail = (status: number, body: object = { error: { code: 'internal', message: 'm' } }) => ({
    body,
    opts: { status, statusText: 'x' },
  });

  it('401 clears session and navigates to login with returnUrl', () => {
    session.set({ user: { id: 1 }, gitlab: {} });
    client.get('/a').subscribe({ error: () => undefined });
    const f = fail(401, { error: { code: 'unauthorized', message: 'no' } });
    http.expectOne('/a').flush(f.body, f.opts);
    expect(session.isAuthenticated()).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login'], {
      queryParams: { returnUrl: '/runners' },
    });
  });

  it('three parallel 401s navigate once', () => {
    for (const u of ['/a', '/b', '/c']) client.get(u).subscribe({ error: () => undefined });
    for (const u of ['/a', '/b', '/c']) {
      http.expectOne(u).flush({ error: { code: 'unauthorized', message: 'no' } }, { status: 401, statusText: 'x' });
    }
    expect(router.navigate).toHaveBeenCalledTimes(1);
  });

  it('401 with SKIP_AUTH_REDIRECT does not navigate', () => {
    client
      .get('/a', { context: new HttpContext().set(SKIP_AUTH_REDIRECT, true) })
      .subscribe({ error: () => undefined });
    http.expectOne('/a').flush({ error: { code: 'unauthorized', message: 'no' } }, { status: 401, statusText: 'x' });
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('500 toasts and rethrows ApiError', () => {
    let caught: unknown;
    client.post('/a', {}).subscribe({ error: (e) => (caught = e) });
    http.expectOne('/a').flush({ error: { code: 'internal', message: 'boom' } }, { status: 500, statusText: 'x' });
    expect(notification.error).toHaveBeenCalledTimes(1);
    expect(caught).toBeInstanceOf(ApiError);
    expect((caught as ApiError).status).toBe(500);
  });

  it('412 toasts the PAT hint', () => {
    client.get('/a').subscribe({ error: () => undefined });
    http.expectOne('/a').flush(
      { error: { code: 'gitlab_credentials_missing', message: 'x' } },
      { status: 412, statusText: 'x' },
    );
    expect(notification.error).toHaveBeenCalledWith(
      'Add a GitLab personal access token in Settings → GitLab access.',
      undefined,
      { label: 'Open settings', link: '/settings?tab=gitlab' },
    );
  });

  it('422 does not toast (caller shows it)', () => {
    let caught: unknown;
    client.post('/a', {}).subscribe({ error: (e) => (caught = e) });
    http.expectOne('/a').flush({ error: { code: 'validation_failed', message: 'bad' } }, { status: 422, statusText: 'x' });
    expect(notification.error).not.toHaveBeenCalled();
    expect((caught as ApiError).code).toBe('validation_failed');
  });

  it('GET retried on 503 then succeeds', () => {
    vi.useFakeTimers();
    let out: unknown;
    client.get('/a').subscribe((v) => (out = v));
    http.expectOne('/a').flush(null, { status: 503, statusText: 'x' });
    vi.advanceTimersByTime(500);
    http.expectOne('/a').flush({ ok: true });
    expect(out).toEqual({ ok: true });
    expect(notification.error).not.toHaveBeenCalled();
  });

  it('POST is not retried on 503', () => {
    vi.useFakeTimers();
    client.post('/a', {}).subscribe({ error: () => undefined });
    http.expectOne('/a').flush(null, { status: 503, statusText: 'x' });
    vi.advanceTimersByTime(5000);
    http.expectNone('/a');
    expect(notification.error).toHaveBeenCalledTimes(1);
  });
});
