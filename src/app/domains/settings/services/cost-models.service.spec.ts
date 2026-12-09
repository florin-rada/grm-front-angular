import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SessionStore } from '../../../core/services/session.store';
import { APP_CONFIG } from '../../../core/tokens/app-config.token';
 import { CostModelsService } from './cost-models.service';

describe('CostModelsService', () => {
  let service: CostModelsService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } }],
    });
    TestBed.inject(SessionStore).set({ user: { id: 1 }, gitlab: {} } as never);
    service = TestBed.inject(CostModelsService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('lists with filter and paging params', () => {
    let result: unknown;
    service.list({ team_id: 2, type: 'per_team' }, { page: 1, per_page: 25 }).subscribe((p) => (result = p));
    const req = http.expectOne((r) => r.url === '/api/v1/cost_models');
    expect(req.request.params.get('team_id')).toBe('2');
    expect(req.request.params.get('type')).toBe('per_team');
    expect(req.request.params.get('per_page')).toBe('25');
    req.flush({ data: [{ id: 4 }], meta: { page: 1, per_page: 25, total: 1 } });
    expect(result).toEqual({ items: [{ id: 4 }], page: 1, per_page: 25, total: 1 });
  });

  it('creates with the rate as a string', () => {
    service.create({ type: 'per_team', team_id: 2, rate: '0.05', currency: 'EUR' }).subscribe();
    const req = http.expectOne('/api/v1/cost_models');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ type: 'per_team', team_id: 2, rate: '0.05', currency: 'EUR' });
    req.flush({ data: { id: 4 } });
  });

  it('update sends only rate and currency', () => {
    service.update(4, { rate: '0.06', currency: 'EUR' }).subscribe();
    const req = http.expectOne('/api/v1/cost_models/4');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ rate: '0.06', currency: 'EUR' });
    req.flush({ data: { id: 4 } });
  });

  it('remove deletes', () => {
    service.remove(4).subscribe();
    const req = http.expectOne('/api/v1/cost_models/4');
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });
});
