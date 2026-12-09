import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SessionStore } from '../../../core/services/session.store';
import { APP_CONFIG } from '../../../core/tokens/app-config.token';
 import { GitlabAccessService } from './gitlab-access.service';

describe('GitlabAccessService', () => {
  let service: GitlabAccessService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } }],
    });
    TestBed.inject(SessionStore).set({ user: { id: 1 }, gitlab: { has_pat: false } } as never);
    service = TestBed.inject(GitlabAccessService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('exposes the session gitlab status', () => {
    expect(service.status()).toEqual({ has_pat: false });
  });

  it('savePat puts the token then re-reads /me', () => {
    let done = false;
    service.savePat({ instance_url: 'https://gitlab.com', token: 'glpat-x' }).subscribe(() => (done = true));
    const put = http.expectOne('/api/v1/me/gitlab/pat');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ instance_url: 'https://gitlab.com', token: 'glpat-x' });
    put.flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne('/api/v1/me').flush({ data: { user: { id: 1 }, gitlab: { has_pat: true, pat_instance_url: 'https://gitlab.com' } } });
    expect(done).toBe(true);
    expect(service.status()?.has_pat).toBe(true);
  });

  it('removePat deletes then re-reads /me', () => {
    service.removePat().subscribe();
    const del = http.expectOne('/api/v1/me/gitlab/pat');
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne('/api/v1/me').flush({ data: { user: { id: 1 }, gitlab: { has_pat: false } } });
  });

  it('does not re-read /me when the save fails', () => {
    let error: unknown;
    service.savePat({ instance_url: 'https://gitlab.com', token: 't' }).subscribe({ error: (e) => (error = e) });
    http.expectOne('/api/v1/me/gitlab/pat').flush({ error: { code: 'validation_failed', message: 'token rejected by GitLab' } }, { status: 422, statusText: 'Unprocessable' });
    expect(error).toBeTruthy();
  });
});
