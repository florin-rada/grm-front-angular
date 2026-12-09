import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '../../../../core/tokens/app-config.token';
import { CostsPageComponent } from './costs-page.component';
import { CostsService } from '../../services/costs.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { FiltersService } from '../../../../shared/services/filters.service';
import { ApiError } from '../../../../core/api/api-error';
import { CostReport } from '../../../../core/api/api.types';

type Mock = ReturnType<typeof vi.fn>;

describe('CostsPageComponent', () => {
  let fixture: ComponentFixture<CostsPageComponent>;
  let svc: Record<'report' | 'trends' | 'topJobs' | 'topRunners' | 'anomalies' | 'utilization' | 'exportCsv', Mock> & {
    trendToSeries: Mock;
    efficiency: Mock;
  };
  let notification: { error: Mock; success: Mock };
  const el = () => fixture.nativeElement as HTMLElement;
  const text = () => el().textContent ?? '';

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(300);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function setup(over: { report?: CostReport; topJobs?: unknown; topRunners?: unknown; anomalies?: unknown[] } = {}) {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ imports: [CostsPageComponent], providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    svc = {
      report: vi.fn().mockReturnValue(of(over.report ?? { totals: [], unpriced_jobs: 0, groups: [] })),
      trends: vi.fn().mockReturnValue(of([])),
      topJobs: vi.fn().mockReturnValue(of(over.topJobs ?? {})),
      topRunners: vi.fn().mockReturnValue(of(over.topRunners ?? {})),
      anomalies: vi.fn().mockReturnValue(of(over.anomalies ?? [])),
      utilization: vi.fn().mockReturnValue(of({ window_seconds: 1, runners: [] })),
      exportCsv: vi.fn().mockReturnValue(of(undefined)),
      trendToSeries: vi.fn().mockReturnValue([]),
      efficiency: vi.fn().mockReturnValue({ avgUtilizationPct: null, costPerJob: [], pricedJobs: 0, unpricedJobs: 0, unpricedSharePct: 0 }),
    };
    notification = { error: vi.fn(), success: vi.fn() };
    TestBed.overrideProvider(CostsService, { useValue: svc });
    TestBed.overrideProvider(NotificationService, { useValue: notification });
    TestBed.overrideProvider(FilterOptionsService, { useValue: { teams: () => of([{ value: 3, label: 'Data' }]) } });
    TestBed.inject(FiltersService).reset();
    fixture = TestBed.createComponent(CostsPageComponent);
    await settle();
  }

  afterEach(() => vi.useRealTimers());

  it('loads every card once after the debounce', async () => {
    await setup();
    expect(svc.report).toHaveBeenCalledTimes(1);
    expect(svc.report.mock.calls[0][1]).toBe('team');
    expect(svc.trends).toHaveBeenCalledTimes(1);
    expect(svc.anomalies).toHaveBeenCalledTimes(1);
    expect(text()).toContain('No unusual days.');
  });

  it('shows per-currency totals without a summed figure and a currency select', async () => {
    await setup({
      report: {
        totals: [{ currency: 'EUR', amount: '90.00' }, { currency: 'USD', amount: '12.00' }],
        unpriced_jobs: 0,
        groups: [{ label: 'Platform', job_count: 10, costs: [{ currency: 'EUR', amount: '90.00' }] }],
      },
      topJobs: { EUR: [], USD: [] },
    });
    expect(text()).toContain('€90.00 · $12.00');
    expect(text()).not.toContain('102.00');
    expect(el().querySelector('select[aria-label="Currency for top lists"]')).not.toBeNull();
  });

  it('shows the unpriced banner with a link to cost models', async () => {
    await setup({ report: { totals: [], unpriced_jobs: 10, groups: [{ job_count: 10 }] } });
    expect(text()).toContain('10 jobs have no cost model and are not counted.');
    const a = Array.from(el().querySelectorAll('a')).find((x) => (x.textContent ?? '').includes('Add a cost model'));
    expect(a?.getAttribute('href')).toBe('/settings?tab=cost-models');
  });

  it('shows the empty message for no priced jobs', async () => {
    await setup({ topJobs: {} });
    expect(text()).toContain('No priced jobs in this window.');
  });

  it('does not request anything for an invalid window', async () => {
    await setup();
    svc.report.mockClear();
    svc.trends.mockClear();
    const filters = TestBed.inject(FiltersService);
    filters.update({ from: new Date('2026-12-09T00:00:00Z'), to: new Date('2026-12-01T00:00:00Z') });
    await settle();
    expect(svc.report).not.toHaveBeenCalled();
    expect(svc.trends).not.toHaveBeenCalled();
    expect(text()).toContain('Start must be before end.');
  });

  it('exports with the current filter and group by, and reports errors', async () => {
    await setup();
    const c = fixture.componentInstance;
    c.exportCsv();
    expect(svc.exportCsv).toHaveBeenCalledWith(expect.objectContaining({ bucket: 'day' }), 'team');
    svc.exportCsv.mockReturnValue(throwError(() => new ApiError(422, 'validation_failed', 'export exceeds 100000 rows; narrow the filter')));
    c.exportCsv();
    expect(notification.error).toHaveBeenCalledWith('export exceeds 100000 rows; narrow the filter');
  });

  it('does not toast export failures the interceptor already reported (5xx), nor export an invalid window', async () => {
    await setup();
    const c = fixture.componentInstance;
    svc.exportCsv.mockReturnValue(throwError(() => new ApiError(503, 'unknown', 'down')));
    c.exportCsv();
    expect(notification.error).not.toHaveBeenCalled();
    TestBed.inject(FiltersService).update({ from: new Date('2026-12-09T00:00:00Z'), to: new Date('2026-12-01T00:00:00Z') });
    await settle();
    svc.exportCsv.mockClear();
    c.exportCsv();
    expect(svc.exportCsv).not.toHaveBeenCalled();
  });

  it('changing group by refetches only the cost report', async () => {
    await setup();
    for (const k of ['report', 'trends', 'topJobs', 'topRunners', 'anomalies', 'utilization'] as const) svc[k].mockClear();
    fixture.componentInstance.onGroupBy('runner');
    await settle();
    expect(svc.report).toHaveBeenCalledTimes(1);
    expect(svc.trends).not.toHaveBeenCalled();
    expect(svc.topJobs).not.toHaveBeenCalled();
    expect(svc.topRunners).not.toHaveBeenCalled();
    expect(svc.anomalies).not.toHaveBeenCalled();
    expect(svc.utilization).not.toHaveBeenCalled();
  });

  it('a rolling preset window resolves against the current time on reload', async () => {
    await setup();
    const first = (svc.report.mock.calls.at(-1)?.[0] as { to: Date }).to.getTime();
    await vi.advanceTimersByTimeAsync(60_000);
    fixture.componentInstance.reload();
    await settle();
    const second = (svc.report.mock.calls.at(-1)?.[0] as { to: Date }).to.getTime();
    expect(second - first).toBeGreaterThanOrEqual(60_000);
  });

  it('changing group by reloads the report with it', async () => {
    await setup();
    fixture.componentInstance.onGroupBy('project');
    await settle();
    expect(svc.report.mock.calls.at(-1)?.[1]).toBe('project');
  });
});
