import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RunnersService } from './runners.service';
import { SessionStore } from '../../../core/services/session.store';
import { APP_CONFIG } from '../../../core/tokens/app-config.token';

describe('RunnersService', () => {
  let service: RunnersService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    TestBed.inject(SessionStore).set({ user: { id: 1 }, gitlab: {} } as never);
    service = TestBed.inject(RunnersService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('list sends filter and paging params and maps the page', () => {
    let result: unknown;
    service.list({ team_id: 3, status: 'online' }, { page: 2, per_page: 25 }).subscribe((p) => (result = p));
    const req = http.expectOne((r) => r.url === '/api/v1/runners');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('team_id')).toBe('3');
    expect(req.request.params.get('status')).toBe('online');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('per_page')).toBe('25');
    expect(req.request.params.has('tag')).toBe(false);
    req.flush({ data: [{ id: 1 }], meta: { page: 2, per_page: 25, total: 26 } });
    expect(result).toEqual({ items: [{ id: 1 }], page: 2, per_page: 25, total: 26 });
  });

  it('get fetches one runner', () => {
    let result: unknown;
    service.get(5).subscribe((r) => (result = r));
    http.expectOne('/api/v1/runners/5').flush({ data: { id: 5 } });
    expect(result).toEqual({ id: 5 });
  });

  it('pause and resume are PUTs of {paused}', () => {
    service.pause(5).subscribe();
    const a = http.expectOne('/api/v1/runners/5');
    expect(a.request.method).toBe('PUT');
    expect(a.request.body).toEqual({ paused: true });
    a.flush({ data: { id: 5, paused: true } });
    service.resume(5).subscribe();
    const b = http.expectOne('/api/v1/runners/5');
    expect(b.request.body).toEqual({ paused: false });
    b.flush({ data: { id: 5, paused: false } });
  });

  it('update puts the patch and returns the runner', () => {
    let result: unknown;
    service.update(5, { tags: ['a'] }).subscribe((r) => (result = r));
    const req = http.expectOne('/api/v1/runners/5');
    expect(req.request.body).toEqual({ tags: ['a'] });
    req.flush({ data: { id: 5, tags: ['a'] } });
    expect(result).toEqual({ id: 5, tags: ['a'] });
  });

  it('setSyncUser puts user_id', () => {
    service.setSyncUser(5, 9).subscribe();
    const req = http.expectOne('/api/v1/runners/5/sync_user');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ user_id: 9 });
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('listFromGitlab reads /runners/from_gitlab', () => {
    let result: unknown;
    service.listFromGitlab().subscribe((r) => (result = r));
    http.expectOne('/api/v1/runners/from_gitlab').flush({ data: [{ id: 7 }] });
    expect(result).toEqual([{ id: 7 }]);
  });

  it('register posts exactly the input, then refreshes filter options and memberships', () => {
    let result: unknown;
    service.register({ gitlab_runner_id: 77, team_id: null, is_shared: false }).subscribe((r) => (result = r));
    const req = http.expectOne('/api/v1/runners');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ gitlab_runner_id: 77, team_id: null, is_shared: false });
    req.flush({ data: { id: 1 } });
    http
      .expectOne((r) => r.url === '/api/v1/teams' && r.method === 'GET')
      .flush({ data: [], meta: { page: 1, per_page: 100, total: 0 } });
    expect(result).toEqual({ id: 1 });
  });

  it('a failed membership refresh does not fail register', () => {
    let result: unknown;
    let failed = false;
    service.register({ gitlab_runner_id: 77 }).subscribe({ next: (r) => (result = r), error: () => (failed = true) });
    http.expectOne('/api/v1/runners').flush({ data: { id: 1 } });
    http.expectOne((r) => r.url === '/api/v1/teams').flush('x', { status: 500, statusText: 'err' });
    expect(failed).toBe(false);
    expect(result).toEqual({ id: 1 });
  });

  it('latestJobs requests the limit', () => {
    let result: unknown;
    service.latestJobs(5).subscribe((r) => (result = r));
    const req = http.expectOne((r) => r.url === '/api/v1/runners/5/jobs/latest');
    expect(req.request.params.get('limit')).toBe('10');
    req.flush({ data: [{ id: 1 }] });
    expect(result).toEqual([{ id: 1 }]);
  });
});
