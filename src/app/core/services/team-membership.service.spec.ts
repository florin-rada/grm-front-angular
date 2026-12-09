import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TeamMembershipService } from './team-membership.service';
import { APP_CONFIG } from '../tokens/app-config.token';

const mk = (from: number, n: number) =>
  Array.from({ length: n }, (_, i) => ({ team: { id: from + i }, role: 'member' }));

describe('TeamMembershipService', () => {
  let svc: TeamMembershipService;
  let http: HttpTestingController;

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
});
