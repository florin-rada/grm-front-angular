import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { InsightsService } from './insights.service';
import { APP_CONFIG } from '../../../core/tokens/app-config.token';
import { InsightView } from '../models/insight-view.model';
import { Page } from '../../../core/api/api.types';

describe('InsightsService', () => {
  let service: InsightsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    service = TestBed.inject(InsightsService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('list sends repeated multi-values and paging', () => {
    let out: Page<InsightView> | undefined;
    service
      .list(
        { status: 'open', types: ['idle', 'zombie'], severities: [], runner_ids: [3] },
        { page: 1, per_page: 25 },
      )
      .subscribe((p) => (out = p));
    const req = http.expectOne(
      '/api/v1/insights?status=open&type=idle&type=zombie&runner_id=3&page=1&per_page=25',
    );
    req.flush({
      data: [{ id: 1, type: 'idle', severity: 'info', details: { value: 72 } }],
      meta: { page: 1, per_page: 25, total: 1 },
    });
    expect(out?.total).toBe(1);
    expect(out?.items[0].view.title).toBe('Idle runner');
  });

  it('list sorts the page by severity', () => {
    let out: Page<InsightView> | undefined;
    service
      .list({ status: 'all', types: [], severities: [], runner_ids: [] }, { page: 1, per_page: 25 })
      .subscribe((p) => (out = p));
    http.expectOne((r) => r.url === '/api/v1/insights').flush({
      data: [
        { id: 1, type: 'idle', severity: 'info' },
        { id: 2, type: 'idle', severity: 'critical' },
      ],
      meta: { page: 1, per_page: 25, total: 2 },
    });
    expect(out?.items.map((i) => i.insight.id)).toEqual([2, 1]);
  });

  it('listForRunner hits the runner path', () => {
    service
      .listForRunner(7, { status: 'open', types: [], severities: ['critical'] }, { page: 2, per_page: 10 })
      .subscribe();
    http
      .expectOne('/api/v1/runners/7/insights?status=open&severity=critical&page=2&per_page=10')
      .flush({ data: [], meta: { page: 2, per_page: 10, total: 0 } });
  });

  it('resolve PUTs with an empty body', () => {
    let out: InsightView | undefined;
    service.resolve(8).subscribe((v) => (out = v));
    const req = http.expectOne('/api/v1/insights/8/resolve');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toBeNull();
    req.flush({ data: { id: 8, type: 'sync_failure', severity: 'critical', resolution: 'manual' } });
    expect(out?.view.title).toBe('Sync failing');
  });
});
