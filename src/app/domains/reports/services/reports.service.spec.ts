import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { errorInterceptor } from '../../../core/interceptors/error.interceptor';
import { NotificationService } from '../../../core/services/notification.service';
import { APP_CONFIG } from '../../../core/tokens/app-config.token';
import { ApiError } from '../../../core/api/api-error';
import { ReportFilter } from '../../../shared/models/report-filter.model';
import { ReportsService } from './reports.service';
import { ReportView } from '../models/report.model';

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

describe('ReportsService', () => {
  let service: ReportsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: NotificationService, useValue: { error: vi.fn() } },
        { provide: Router, useValue: { navigate: vi.fn(), url: '/reports' } },
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    service = TestBed.inject(ReportsService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('load all uses /reports/summary and normalises it', () => {
    let view: ReportView | undefined;
    service.load({ kind: 'all' }, filter({ team_ids: [9] })).subscribe((v) => (view = v));
    const req = http.expectOne((r) => r.url === '/api/v1/reports/summary');
    expect(req.request.params.getAll('team_id')).toEqual(['9']);
    expect(req.request.params.get('bucket')).toBe('day');
    req.flush({
      data: {
        runner_count: 4,
        totals: { job_count: 3, status_counts: { success: 3 } },
        series: [{ bucket_start: '2026-12-01T00:00:00Z' }],
        by_status: { success: 2, failed: 1 },
      },
    });
    expect(view).toEqual({
      label: 'All runners',
      totals: { job_count: 3, status_counts: { success: 3 } },
      series: [{ bucket_start: '2026-12-01T00:00:00Z' }],
      by_status: { success: 2, failed: 1 },
      by_runner: null,
      runner_count: 4,
    });
  });

  it('load team uses the path id and omits team_id', () => {
    let view: ReportView | undefined;
    service.load({ kind: 'team', id: 5 }, filter({ team_ids: [9], runner_ids: [2] })).subscribe((v) => (view = v));
    const req = http.expectOne((r) => r.url === '/api/v1/reports/teams/5');
    expect(req.request.params.has('team_id')).toBe(false);
    expect(req.request.params.getAll('runner_id')).toEqual(['2']);
    expect(req.request.params.get('from')).toBeTruthy();
    expect(req.request.params.get('bucket')).toBe('day');
    req.flush({
      data: {
        team: { id: 5, name: 'Platform' },
        totals: { job_count: 4, status_counts: { failed: 1, success: 3 } },
        series: [],
        by_runner: [{ id: 1, label: 'r1' }, { id: 2, label: 'r2' }],
      },
    });
    expect(view?.label).toBe('Platform');
    expect(view?.by_status).toEqual({ failed: 1, success: 3 });
    expect(view?.by_runner?.length).toBe(2);
    expect(view?.runner_count).toBe(2);
  });

  it('load runner omits runner_id and falls back to a runner label', () => {
    let view: ReportView | undefined;
    service.load({ kind: 'runner', id: 4 }, filter({ runner_ids: [1] })).subscribe((v) => (view = v));
    const req = http.expectOne((r) => r.url === '/api/v1/reports/runners/4');
    expect(req.request.params.has('runner_id')).toBe(false);
    req.flush({ data: { runner: { id: 4 }, totals: {}, series: [] } });
    expect(view).toEqual({
      label: 'Runner #4',
      totals: {},
      series: [],
      by_status: {},
      by_runner: null,
      runner_count: 1,
    });
  });

  it('load project omits project_id', () => {
    let view: ReportView | undefined;
    service.load({ kind: 'project', id: 8 }, filter({ project_ids: [3] })).subscribe((v) => (view = v));
    const req = http.expectOne((r) => r.url === '/api/v1/reports/projects/8');
    expect(req.request.params.has('project_id')).toBe(false);
    req.flush({ data: { project: { id: 8, path_with_namespace: 'g/app' }, totals: {}, series: [], by_runner: [] } });
    expect(view?.label).toBe('g/app');
    expect(view?.by_runner).toEqual([]);
  });

  it('tags returns by_tag, empty when missing', () => {
    let result: unknown;
    service.tags(filter({ tags: ['docker'] })).subscribe((r) => (result = r));
    const req = http.expectOne((r) => r.url === '/api/v1/reports/tags');
    expect(req.request.params.getAll('tag')).toEqual(['docker']);
    req.flush({ data: {} });
    expect(result).toEqual([]);
  });

  it('searchJobs pages /statistics without bucket', () => {
    let page: unknown;
    service.searchJobs(filter({ statuses: ['failed'] }), { page: 1, per_page: 50 }).subscribe((p) => (page = p));
    const req = http.expectOne((r) => r.url === '/api/v1/statistics');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('per_page')).toBe('50');
    expect(req.request.params.has('bucket')).toBe(false);
    expect(req.request.params.getAll('status')).toEqual(['failed']);
    req.flush({ data: [{ id: 1 }], meta: { page: 1, per_page: 50, total: 1 } });
    expect(page).toEqual({ items: [{ id: 1 }], page: 1, per_page: 50, total: 1 });
  });

  it('exportJobs fetches the json export without bucket', () => {
    service.exportJobs(filter(), 'json').subscribe();
    const req = http.expectOne((r) => r.url === '/api/v1/export/jobs.json');
    expect(req.request.params.has('bucket')).toBe(false);
    expect(req.request.params.get('from')).toBeTruthy();
    req.flush(new Blob(['[]']), { headers: { 'Content-Disposition': 'attachment; filename="jobs.json"' } });
  });

  it('exportJobs csv surfaces a 422', () => {
    let error: unknown;
    service.exportJobs(filter(), 'csv').subscribe({ error: (e) => (error = e) });
    const req = http.expectOne((r) => r.url === '/api/v1/export/jobs.csv');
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
