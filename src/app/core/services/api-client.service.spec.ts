import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApiClientService } from './api-client.service';
import { APP_CONFIG } from '../tokens/app-config.token';

describe('ApiClientService', () => {
  let api: ApiClientService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    api = TestBed.inject(ApiClientService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('get unwraps data', () => {
    let out: unknown;
    api.get('/runners/1').subscribe((v) => (out = v));
    const req = http.expectOne((r) => r.url === '/api/v1/runners/1');
    req.flush({ data: { id: 1 } });
    expect(out).toEqual({ id: 1 });
  });

  it('getPage maps meta', () => {
    let out: unknown;
    api.getPage('/runners').subscribe((v) => (out = v));
    http.expectOne((r) => r.url === '/api/v1/runners').flush({
      data: [{ id: 1 }],
      meta: { page: 2, per_page: 25, total: 26 },
    });
    expect(out).toEqual({ items: [{ id: 1 }], page: 2, per_page: 25, total: 26 });
  });

  it('repeats array params and drops empties', () => {
    api.get('/x', { runner_id: [1, 2], tag: [], team_id: null, name: '', page: 1 }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/v1/x');
    expect(req.request.urlWithParams).toBe('/api/v1/x?runner_id=1&runner_id=2&page=1');
    req.flush({ data: null });
  });

  it('serialises Date as ISO', () => {
    api.get('/x', { from: new Date('2026-01-01T00:00:00Z') }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/v1/x');
    expect(req.request.params.get('from')).toBe('2026-01-01T00:00:00.000Z');
    req.flush({ data: null });
  });

  it('delete of 204 emits undefined', () => {
    let emitted = false;
    let out: unknown = 'unset';
    api.delete('/teams/1').subscribe((v) => {
      emitted = true;
      out = v;
    });
    http.expectOne('/api/v1/teams/1').flush(null, { status: 204, statusText: 'No Content' });
    expect(emitted).toBe(true);
    expect(out).toBeUndefined();
  });

  it('getBlob reads filename from Content-Disposition', () => {
    let out: { blob: Blob; filename: string | null } | undefined;
    api.getBlob('/export/jobs').subscribe((v) => (out = v));
    http.expectOne((r) => r.url === '/api/v1/export/jobs').flush(new Blob(['a,b']), {
      headers: { 'Content-Disposition': 'attachment; filename="jobs-20260101-20260131.csv"' },
    });
    expect(out?.filename).toBe('jobs-20260101-20260131.csv');
    expect(out?.blob).toBeInstanceOf(Blob);
  });

  it('url builds a full path with query', () => {
    expect(api.url('/auth/gitlab/login', { return_to: '/runners' })).toBe(
      '/api/v1/auth/gitlab/login?return_to=/runners',
    );
  });
});
