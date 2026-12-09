import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SessionStore } from '../../../core/services/session.store';
import { APP_CONFIG } from '../../../core/tokens/app-config.token';
 import { AlertRulesService } from './alert-rules.service';

describe('AlertRulesService', () => {
  let service: AlertRulesService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } }],
    });
    TestBed.inject(SessionStore).set({ user: { id: 1 }, gitlab: {} } as never);
    service = TestBed.inject(AlertRulesService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('lists a page', () => {
    let result: unknown;
    service.list({ page: 2, per_page: 10 }).subscribe((p) => (result = p));
    http.expectOne('/api/v1/alert_rules?page=2&per_page=10').flush({ data: [{ id: 1 }], meta: { page: 2, per_page: 10, total: 11 } });
    expect(result).toEqual({ items: [{ id: 1 }], page: 2, per_page: 10, total: 11 });
  });

  it('creates a rule', () => {
    service.create({ type: 'cost_spike', team_id: null, threshold: '20', enabled: true }).subscribe();
    const req = http.expectOne('/api/v1/alert_rules');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ type: 'cost_spike', team_id: null, threshold: '20', enabled: true });
    req.flush({ data: { id: 1 } });
  });

  it('update always sends enabled, team_id and threshold (null clears)', () => {
    service.update(3, { enabled: false, team_id: null, threshold: null }).subscribe();
    const req = http.expectOne('/api/v1/alert_rules/3');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ enabled: false, team_id: null, threshold: null });
    req.flush({ data: { id: 3 } });
  });

  it('update fills missing team_id and threshold with null', () => {
    service.update(3, { enabled: true }).subscribe();
    const req = http.expectOne('/api/v1/alert_rules/3');
    expect(req.request.body).toEqual({ enabled: true, team_id: null, threshold: null });
    req.flush({ data: { id: 3 } });
  });

  it('remove deletes', () => {
    service.remove(3).subscribe();
    const req = http.expectOne('/api/v1/alert_rules/3');
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });
});
