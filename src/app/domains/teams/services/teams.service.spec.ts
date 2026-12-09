import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TeamsService } from './teams.service';
import { SessionStore } from '../../../core/services/session.store';
import { APP_CONFIG } from '../../../core/tokens/app-config.token';

describe('TeamsService', () => {
  let service: TeamsService;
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
    service = TestBed.inject(TeamsService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  const flushMembership = () =>
    http
      .expectOne((r) => r.url === '/api/v1/teams' && r.method === 'GET')
      .flush({ data: [], meta: { page: 1, per_page: 100, total: 0 } });

  it('list sends paging params and maps the page', () => {
    let result: unknown;
    service.list({ page: 2, per_page: 10 }).subscribe((p) => (result = p));
    http
      .expectOne('/api/v1/teams?page=2&per_page=10')
      .flush({ data: [{ role: 'owner' }], meta: { page: 2, per_page: 10, total: 11 } });
    expect(result).toEqual({ items: [{ role: 'owner' }], page: 2, per_page: 10, total: 11 });
  });

  it('create posts then refreshes memberships', () => {
    let result: unknown;
    service.create({ name: 'Platform', description: '' }).subscribe((r) => (result = r));
    const req = http.expectOne('/api/v1/teams');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ name: 'Platform', description: '' });
    req.flush({ data: { team: { id: 2 }, role: 'owner' } });
    flushMembership();
    expect(result).toEqual({ team: { id: 2 }, role: 'owner' });
  });

  it('create still succeeds when the membership refresh fails', () => {
    let done = false;
    service.create({ name: 'A' }).subscribe(() => (done = true));
    http.expectOne('/api/v1/teams').flush({ data: {} });
    http
      .expectOne((r) => r.url === '/api/v1/teams' && r.method === 'GET')
      .flush('x', { status: 500, statusText: 'err' });
    expect(done).toBe(true);
  });

  it('unassignRunner deletes and emits runner_deleted', () => {
    let result: unknown;
    service.unassignRunner(2, 9).subscribe((r) => (result = r));
    const req = http.expectOne('/api/v1/teams/2/runners/9');
    expect(req.request.method).toBe('DELETE');
    req.flush({ data: { runner_deleted: true } });
    flushMembership();
    expect(result).toEqual({ runner_deleted: true });
  });

  it('changeRole puts the role', () => {
    service.changeRole(2, 7, 'owner').subscribe();
    const req = http.expectOne('/api/v1/teams/2/members/7');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ role: 'owner' });
    req.flush(null, { status: 204, statusText: 'No Content' });
    flushMembership();
  });

  it('assignRunner posts is_shared and setSharing puts it', () => {
    service.assignRunner(2, 9, true).subscribe();
    const post = http.expectOne('/api/v1/teams/2/runners/9');
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ is_shared: true });
    post.flush({ data: { team_id: 2, runner_id: 9, is_shared: true } });
    flushMembership();

    service.setSharing(2, 9, false).subscribe();
    const put = http.expectOne('/api/v1/teams/2/runners/9');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ is_shared: false });
    put.flush({ data: { team_id: 2, runner_id: 9, is_shared: false } });
  });

  it('addMember posts and removeMember deletes', () => {
    service.addMember(2, { email: 'a@b.c', role: 'admin' }).subscribe();
    const post = http.expectOne('/api/v1/teams/2/members');
    expect(post.request.body).toEqual({ email: 'a@b.c', role: 'admin' });
    post.flush({ data: { user_id: 3 } });

    service.removeMember(2, 3).subscribe();
    const del = http.expectOne('/api/v1/teams/2/members/3');
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });
    flushMembership();
  });

  it('remove deletes the team and refreshes', () => {
    service.remove(2).subscribe();
    const del = http.expectOne('/api/v1/teams/2');
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });
    flushMembership();
  });
});
