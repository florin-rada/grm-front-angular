import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TeamMembershipService } from './team-membership.service';
import { SessionStore } from './session.store';
import { APP_CONFIG } from '../tokens/app-config.token';

const mk = (from: number, n: number) =>
  Array.from({ length: n }, (_, i) => ({ team: { id: from + i }, role: 'member' }));

describe('TeamMembershipService', () => {
  let svc: TeamMembershipService;
  let http: HttpTestingController;
  let session: SessionStore;
  const signIn = (id: number) =>
    session.set({ user: { id, email: 'a@b.c', is_admin: false }, gitlab: { has_oauth: true, has_pat: false } } as never);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    svc = TestBed.inject(TeamMembershipService);
    http = TestBed.inject(HttpTestingController);
    session = TestBed.inject(SessionStore);
    signIn(1);
  });
  afterEach(() => http.verify());

  function loadAll(): void {
    svc.load().subscribe();
    http
      .expectOne('/api/v1/teams?per_page=100&page=1')
      .flush({ data: mk(1, 100), meta: { page: 1, per_page: 100, total: 150 } });
    http
      .expectOne('/api/v1/teams?per_page=100&page=2')
      .flush({ data: mk(101, 50), meta: { page: 2, per_page: 100, total: 150 } });
  }

  it('fetches all pages', () => {
    loadAll();
    expect(svc.teams().length).toBe(150);
    expect(svc.loaded()).toBe(true);
  });

  it('load() twice only issues the initial requests', () => {
    loadAll();
    svc.load().subscribe();
    http.expectNone('/api/v1/teams?per_page=100&page=1');
  });

  it('refresh() forces a reload and clear() resets', () => {
    loadAll();
    svc.refresh().subscribe();
    http.expectOne('/api/v1/teams?per_page=100&page=1').flush({ data: mk(1, 1), meta: { page: 1, per_page: 100, total: 1 } });
    expect(svc.teams().length).toBe(1);
    svc.clear();
    expect(svc.teams()).toEqual([]);
    expect(svc.loaded()).toBe(false);
  });

  const P1 = '/api/v1/teams?per_page=100&page=1';
  const one = (id: number) => ({ data: mk(id, 1), meta: { page: 1, per_page: 100, total: 1 } });

  it('re-fetches when a different user is signed in without logout', () => {
    svc.load().subscribe();
    http.expectOne(P1).flush(one(1));
    signIn(2);
    let out: unknown[] = [];
    svc.load().subscribe((t) => (out = t));
    http.expectOne(P1).flush(one(50));
    expect(out.length).toBe(1);
    expect(svc.teams()[0].team?.id).toBe(50);
  });

  it('clears and returns [] when the session user is gone', () => {
    svc.load().subscribe();
    http.expectOne(P1).flush(one(1));
    session.clear();
    let out: unknown[] | undefined;
    svc.load().subscribe((t) => (out = t));
    expect(out).toEqual([]);
    expect(svc.loaded()).toBe(false);
    http.expectNone(P1);
  });

  it('shares an in-flight request between concurrent load() calls', () => {
    svc.load().subscribe();
    svc.load().subscribe();
    http.expectOne(P1).flush(one(1));
    expect(svc.teams().length).toBe(1);
  });

  it('ignores a response that completes after clear()', () => {
    svc.load().subscribe();
    const req = http.expectOne(P1);
    svc.clear();
    req.flush(one(1));
    expect(svc.teams()).toEqual([]);
    expect(svc.loaded()).toBe(false);
  });
});
