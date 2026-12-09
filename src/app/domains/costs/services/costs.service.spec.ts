import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { errorInterceptor } from '../../../core/interceptors/error.interceptor';
import { NotificationService } from '../../../core/services/notification.service';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CostsService } from './costs.service';
import { ReportFilter } from '../../../shared/models/report-filter.model';
import { APP_CONFIG } from '../../../core/tokens/app-config.token';
import { ApiError } from '../../../core/api/api-error';
import { CostReport, UtilizationReport } from '../../../core/api/api.types';

const filter = (over: Partial<ReportFilter> = {}): ReportFilter => ({
  from: new Date('2026-12-01T00:00:00Z'),
  to: new Date('2026-12-08T00:00:00Z'),
  bucket: 'day',
  team_ids: [],
  runner_ids: [],
  project_ids: [],
  tags: [],
  statuses: [],
  branches: [],
  names: [],
  ...over,
});

describe('CostsService', () => {
  let service: CostsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: NotificationService, useValue: { error: vi.fn() } },
        { provide: Router, useValue: { navigate: vi.fn(), url: '/costs' } },
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    service = TestBed.inject(CostsService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('report sends group_by and no bucket', () => {
    let result: unknown;
    service.report(filter({ team_ids: [1, 2] }), 'project').subscribe((r) => (result = r));
    const req = http.expectOne((r) => r.url === '/api/v1/reports/cost');
    expect(req.request.params.get('group_by')).toBe('project');
    expect(req.request.params.has('bucket')).toBe(false);
    expect(req.request.params.get('from')).toBeTruthy();
    expect(req.request.params.get('to')).toBeTruthy();
    expect(req.request.params.getAll('team_id')).toEqual(['1', '2']);
    req.flush({ data: { totals: [], groups: [] } });
    expect(result).toEqual({ totals: [], groups: [] });
  });

  it('trends sends the bucket', () => {
    service.trends(filter({ bucket: 'week' })).subscribe();
    const req = http.expectOne((r) => r.url === '/api/v1/reports/cost/trends');
    expect(req.request.params.get('bucket')).toBe('week');
    req.flush({ data: [] });
  });

  it('topJobs sends the limit and emits an empty map', () => {
    let result: unknown;
    service.topJobs(filter()).subscribe((r) => (result = r));
    const req = http.expectOne((r) => r.url === '/api/v1/reports/cost/top_jobs');
    expect(req.request.params.get('limit')).toBe('10');
    expect(req.request.params.has('bucket')).toBe(false);
    req.flush({ data: {} });
    expect(result).toEqual({});
  });

  it('topRunners sends the limit', () => {
    service.topRunners(filter(), 5).subscribe();
    const req = http.expectOne((r) => r.url === '/api/v1/reports/cost/top_runners');
    expect(req.request.params.get('limit')).toBe('5');
    req.flush({ data: {} });
  });

  it('anomalies and utilization hit their endpoints', () => {
    service.anomalies(filter()).subscribe();
    http.expectOne((r) => r.url === '/api/v1/reports/cost/anomalies').flush({ data: [] });
    service.utilization(filter()).subscribe();
    const req = http.expectOne((r) => r.url === '/api/v1/dashboard/runner_utilization');
    expect(req.request.params.has('bucket')).toBe(false);
    req.flush({ data: { window_seconds: 1, runners: [] } });
  });

  it('trendToSeries makes one series per currency', () => {
    const series = service.trendToSeries(
      [
        { bucket_start: '2026-12-01T00:00:00Z', costs: [{ currency: 'EUR', amount: '1.50' }, { currency: 'USD', amount: '2.00' }] },
        { bucket_start: '2026-12-02T00:00:00Z', costs: [{ currency: 'EUR', amount: '0.00' }, { currency: 'USD', amount: '3.00' }] },
      ],
      'day',
    );
    expect(series).toEqual([
      { name: 'EUR', series: [{ name: '2026-12-01', value: 1.5 }, { name: '2026-12-02', value: 0 }] },
      { name: 'USD', series: [{ name: '2026-12-01', value: 2 }, { name: '2026-12-02', value: 3 }] },
    ]);
  });

  it('efficiency derives priced jobs, cost per job, utilization and unpriced share', () => {
    const report: CostReport = {
      totals: [{ currency: 'EUR', amount: '90.00' }],
      unpriced_jobs: 10,
      groups: [{ job_count: 40 }, { job_count: 10 }],
    };
    const util = { window_seconds: 1, runners: [{ utilization_pct: 50 }, { utilization_pct: 75 }] } as UtilizationReport;
    expect(service.efficiency(report, util)).toEqual({
      avgUtilizationPct: 62.5,
      costPerJob: [{ currency: 'EUR', amount: '2.25' }],
      pricedJobs: 40,
      unpricedJobs: 10,
      unpricedSharePct: 20,
    });
  });

  it('efficiency hides cost per job when the report has several currencies', () => {
    const report: CostReport = {
      totals: [{ currency: 'EUR', amount: '90.00' }, { currency: 'USD', amount: '50.00' }],
      unpriced_jobs: 0,
      groups: [{ job_count: 10 }],
    };
    expect(service.efficiency(report, null).costPerJob).toEqual([]);
  });

  it('efficiency of an empty report', () => {
    expect(service.efficiency({}, null)).toEqual({
      avgUtilizationPct: null,
      costPerJob: [],
      pricedJobs: 0,
      unpricedJobs: 0,
      unpricedSharePct: 0,
    });
  });

  it('exportCsv downloads the server file and surfaces a 422', () => {
    let error: unknown;
    service.exportCsv(filter(), 'team').subscribe({ error: (e) => (error = e) });
    const req = http.expectOne((r) => r.url === '/api/v1/export/cost_report.csv');
    expect(req.request.params.get('group_by')).toBe('team');
    expect(req.request.params.has('bucket')).toBe(false);
    req.flush(
      new Blob([JSON.stringify({ error: { code: 'validation_failed', message: 'export exceeds 100000 rows; narrow the filter' } })]),
      { status: 422, statusText: 'Unprocessable' },
    );
    return new Promise<void>((resolve) =>
      setTimeout(() => {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).message).toBe('export exceeds 100000 rows; narrow the filter');
        resolve();
      }, 20),
    );
  });
});
