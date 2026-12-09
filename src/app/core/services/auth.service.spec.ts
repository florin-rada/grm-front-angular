import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AuthService } from './auth.service';
import { SessionStore } from './session.store';
import { TeamMembershipService } from './team-membership.service';
import { APP_CONFIG } from '../tokens/app-config.token';

const ME = {
  data: { user: { id: 1, email: 'a@b.c', is_admin: false }, gitlab: { has_oauth: true, has_pat: false } },
};

describe('AuthService', () => {
  let auth: AuthService;
  let store: SessionStore;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    auth = TestBed.inject(AuthService);
    store = TestBed.inject(SessionStore);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  const flushTeams = (items: object[] = []) =>
    http
      .expectOne((r) => r.url === '/api/v1/teams')
      .flush({ data: items, meta: { page: 1, per_page: 100, total: items.length } });

  it('ensureSession loads team membership before emitting true', () => {
    let out: boolean | undefined;
    auth.ensureSession().subscribe((v) => (out = v));
    http.expectOne('/api/v1/me').flush(ME);
    expect(out).toBeUndefined();
    flushTeams([{ team: { id: 2, name: 'T' }, role: 'admin' }]);
    expect(out).toBe(true);
    expect(TestBed.inject(TeamMembershipService).teams()).toHaveLength(1);
  });

  it('ensureSession still signs in when the membership request fails', () => {
    let out: boolean | undefined;
    auth.ensureSession().subscribe((v) => (out = v));
    http.expectOne('/api/v1/me').flush(ME);
    http.expectOne((r) => r.url === '/api/v1/teams').flush({}, { status: 500, statusText: 'Err' });
    expect(out).toBe(true);
    expect(store.isAuthenticated()).toBe(true);
  });

  it('refreshSession success stores the user', () => {
    let out: boolean | undefined;
    auth.refreshSession().subscribe((v) => (out = v));
    http.expectOne('/api/v1/me').flush(ME);
    expect(out).toBe(true);
    expect(store.user()?.id).toBe(1);
  });

  it('refreshSession 401 emits false and marks checked', () => {
    let out: boolean | undefined;
    auth.refreshSession().subscribe((v) => (out = v));
    http.expectOne('/api/v1/me').flush({ error: { code: 'unauthorized', message: 'no' } }, { status: 401, statusText: 'Unauthorized' });
    expect(out).toBe(false);
    expect(store.isAuthenticated()).toBe(false);
    expect(store.checked()).toBe(true);
  });

  it('ensureSession twice issues one GET /me', () => {
    auth.ensureSession().subscribe();
    http.expectOne('/api/v1/me').flush(ME);
    flushTeams();
    let out: boolean | undefined;
    auth.ensureSession().subscribe((v) => (out = v));
    expect(out).toBe(true);
  });

  it('ensureSession after a 401 does not call again', () => {
    auth.ensureSession().subscribe();
    http.expectOne('/api/v1/me').flush({}, { status: 401, statusText: 'Unauthorized' });
    let out: boolean | undefined;
    auth.ensureSession().subscribe((v) => (out = v));
    expect(out).toBe(false);
  });

  it('logout clears the store even on error', () => {
    store.set(ME.data);
    auth.logout().subscribe({ error: () => undefined });
    http.expectOne({ method: 'POST', url: '/api/v1/auth/logout' }).flush({}, { status: 500, statusText: 'Err' });
    expect(store.isAuthenticated()).toBe(false);
  });

  it('logout clears team memberships', () => {
    const membership = TestBed.inject(TeamMembershipService);
    const spy = vi.spyOn(membership, 'clear');
    auth.logout().subscribe();
    http.expectOne({ method: 'POST', url: '/api/v1/auth/logout' }).flush({});
    expect(spy).toHaveBeenCalled();
  });

  it('loginWithKeycloak posts then refreshes the session', () => {
    let done = false;
    auth.loginWithKeycloak({ username: 'u', password: 'p' }).subscribe(() => (done = true));
    const req = http.expectOne({ method: 'POST', url: '/api/v1/auth/keycloak/login' });
    expect(req.request.body).toEqual({ username: 'u', password: 'p' });
    req.flush({ data: ME.data.user });
    http.expectOne('/api/v1/me').flush(ME);
    flushTeams();
    expect(done).toBe(true);
    expect(store.user()?.id).toBe(1);
  });

  it('rememberReturnUrl stores a path and clears a stale one when absent', () => {
    auth.rememberReturnUrl('/costs');
    expect(sessionStorage.getItem('grm.returnUrl')).toBe('/costs');
    auth.rememberReturnUrl(null);
    expect(sessionStorage.getItem('grm.returnUrl')).toBeNull();
  });

  it('a /me 500 leaves the session unchecked so the next ensureSession retries', () => {
    auth.ensureSession().subscribe({ error: () => undefined });
    http.expectOne('/api/v1/me').flush({}, { status: 500, statusText: 'Err' });
    expect(store.checked()).toBe(false);
    auth.ensureSession().subscribe();
    http.expectOne('/api/v1/me').flush(ME);
    flushTeams();
    expect(store.isAuthenticated()).toBe(true);
  });

  it('completeLogin loads membership', () => {
    auth.completeLogin().subscribe();
    http.expectOne('/api/v1/me').flush(ME);
    flushTeams();
  });

  it('consumeReturnUrl rejects protocol-relative URLs', () => {
    sessionStorage.setItem('grm.returnUrl', '//evil.com');
    expect(auth.consumeReturnUrl()).toBe('/dashboard');
  });

  it('consumeReturnUrl returns and removes a stored path', () => {
    sessionStorage.setItem('grm.returnUrl', '/costs?x=1');
    expect(auth.consumeReturnUrl()).toBe('/costs?x=1');
    expect(sessionStorage.getItem('grm.returnUrl')).toBeNull();
    expect(auth.consumeReturnUrl()).toBe('/dashboard');
  });
});
