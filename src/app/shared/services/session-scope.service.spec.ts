import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { APP_CONFIG } from '../../core/tokens/app-config.token';
import { SessionStore } from '../../core/services/session.store';
import { FilterOptionsService } from './filter-options.service';
import { FiltersService } from './filters.service';
import { SessionScopeService } from './session-scope.service';

const me = (id: number) => ({
  user: { id, email: 'a@b.c', is_admin: false },
  gitlab: { has_oauth: true, has_pat: false },
});
const teams = (n: number) => ({
  data: Array.from({ length: n }, (_, i) => ({ team: { id: i + 1, name: `T${i + 1}` } })),
});

describe('SessionScopeService', () => {
  let http: HttpTestingController;
  let store: SessionStore;
  let options: FilterOptionsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    store = TestBed.inject(SessionStore);
    options = TestBed.inject(FilterOptionsService);
    TestBed.inject(SessionScopeService);
    TestBed.tick();
  });
  afterEach(() => http.verify());

  const flushTeams = (n: number) =>
    http
      .expectOne((r) => r.url === '/api/v1/teams')
      .flush({ ...teams(n), meta: { page: 1, per_page: 100, total: n } });

  it('after logout the next teams() call issues a new request and filters reset', () => {
    store.set(me(1));
    TestBed.tick();
    options.teams().subscribe();
    flushTeams(1);
    options.teams().subscribe(); // cached: no request
    http.expectNone((r) => r.url === '/api/v1/teams');

    TestBed.inject(FiltersService).update({ team_ids: [5] });
    store.clear();
    TestBed.tick();
    expect(TestBed.inject(FiltersService).filter().team_ids).toEqual([]);
    options.teams().subscribe();
    flushTeams(1);
  });

  it('pages through every team instead of truncating at 100', () => {
    let out: unknown[] = [];
    options.teams().subscribe((o) => (out = o));
    http
      .expectOne((r) => r.url === '/api/v1/teams' && r.params.get('page') === '1')
      .flush({ ...teams(2), meta: { page: 1, per_page: 2, total: 3 } });
    http
      .expectOne((r) => r.url === '/api/v1/teams' && r.params.get('page') === '2')
      .flush({ data: [{ team: { id: 3, name: 'T3' } }], meta: { page: 2, per_page: 2, total: 3 } });
    expect(out).toHaveLength(3);
  });
});
