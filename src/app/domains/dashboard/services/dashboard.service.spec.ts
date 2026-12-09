import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { DashboardService } from './dashboard.service';
import { errorInterceptor } from '../../../core/interceptors/error.interceptor';
import { NotificationService } from '../../../core/services/notification.service';
import { APP_CONFIG } from '../../../core/tokens/app-config.token';
import { Overview, UtilizationReport } from '../../../core/api/api.types';
import { ReportFilter } from '../../../shared/models/report-filter.model';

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

const overview = (over: Partial<Overview> = {}): Overview => ({
  total_runners: 12,
  active_runners: 9,
  running_jobs: 3,
  pending_jobs: 1,
  failures_24h: 4,
  cost_today: [{ currency: 'EUR', amount: '3.20' }],
  recent_failures: [],
  open_insights: { critical: 1, warning: 2, info: 0 },
  ...over,
});

describe('DashboardService', () => {
  let service: DashboardService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: NotificationService, useValue: { error: vi.fn() } },
        { provide: Router, useValue: { navigate: vi.fn(), url: '/dashboard' } },
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    service = TestBed.inject(DashboardService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests the overview with scope only and no time window', () => {
    service.overview({ team_ids: [2], runner_ids: [], tags: ['gpu'] }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/v1/dashboard/overview');
    expect(req.request.params.get('team_id')).toBe('2');
    expect(req.request.params.get('tag')).toBe('gpu');
    expect(req.request.params.has('from')).toBe(false);
    expect(req.request.params.has('to')).toBe(false);
    expect(req.request.params.has('runner_id')).toBe(false);
    req.flush({ data: overview() });
  });

  it('requests utilization for the report filter', () => {
    service.utilization(filter({ team_ids: [2] })).subscribe();
    const req = http.expectOne((r) => r.url === '/api/v1/dashboard/runner_utilization');
    expect(req.request.params.get('team_id')).toBe('2');
    expect(req.request.params.has('bucket')).toBe(false);
    req.flush({ data: { window_seconds: 1, runners: [] } });
  });

  it('requests top offenders with a limit', () => {
    service.topOffenders(filter()).subscribe();
    const req = http.expectOne((r) => r.url === '/api/v1/dashboard/top_offenders');
    expect(req.request.params.get('limit')).toBe('5');
    expect(req.request.params.has('bucket')).toBe(false);
    expect(req.request.params.get('from')).toBeTruthy();
    req.flush({ data: {} });
  });

  describe('toKpis', () => {
    it('maps the overview to KPI items', () => {
      expect(service.toKpis(overview())).toEqual([
        { label: 'Runners', value: '12' },
        { label: 'Active runners', value: '9' },
        { label: 'Running jobs', value: '3' },
        { label: 'Pending jobs', value: '1' },
        { label: 'Failures (24h)', value: '4', tone: 'bad' },
        { label: 'Cost today', value: '€3.20' },
        { label: 'Open insights', value: '1 critical · 2 warning · 0 info', tone: 'bad' },
      ]);
    });

    it('marks zero failures good', () => {
      const k = service.toKpis(overview({ failures_24h: 0 }));
      expect(k[4].tone).toBe('good');
    });

    it('shows a dash when nothing was spent today', () => {
      const k = service.toKpis(overview({ cost_today: [] }));
      expect(k[5].value).toBe('—');
    });

    it('tolerates a missing open_insights block', () => {
      const k = service.toKpis(overview({ open_insights: undefined }));
      expect(k[6].value).toBe('0 critical · 0 warning · 0 info');
      expect(k[6].tone).not.toBe('bad');
    });
  });

  describe('utilizationChart', () => {
    const report = (n: number): UtilizationReport => ({
      window_seconds: 1,
      runners: Array.from({ length: n }, (_, i) => ({
        runner_id: i + 1,
        description: i === 0 ? '' : `r${i + 1}`,
        utilization_pct: 100 - i,
      })),
    });

    it('keeps the server order and truncates to 10', () => {
      const out = service.utilizationChart(report(12));
      expect(out).toHaveLength(10);
      expect(out[0]).toEqual({ name: 'Runner #1', value: 100 });
      expect(out[1]).toEqual({ name: 'r2', value: 99 });
    });
  });
});
