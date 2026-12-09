import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { APP_CONFIG } from '../../../../core/tokens/app-config.token';
import { DashboardPageComponent } from './dashboard-page.component';
import { DashboardService } from '../../services/dashboard.service';
import { CostsService } from '../../../costs';
import { InsightsService } from '../../../insights';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { FiltersService } from '../../../../shared/services/filters.service';
import { Overview } from '../../../../core/api/api.types';

type Mock = ReturnType<typeof vi.fn>;

const emptyOverview: Overview = {
  total_runners: 0,
  active_runners: 0,
  running_jobs: 0,
  pending_jobs: 0,
  failures_24h: 0,
  cost_today: [],
  recent_failures: [],
  open_insights: { critical: 0, warning: 0, info: 0 },
};

describe('DashboardPageComponent', () => {
  let fixture: ComponentFixture<DashboardPageComponent>;
  let dash: Record<'overview' | 'utilization' | 'topOffenders', Mock> & {
    toKpis: Mock;
    utilizationChart: Mock;
  };
  let costs: { trends: Mock; trendToSeries: Mock };
  let insights: { list: Mock };
  const el = () => fixture.nativeElement as HTMLElement;
  const text = () => el().textContent ?? '';

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(300);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function setup(over: { overview?: Overview; offenders?: unknown } = {}) {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    dash = {
      overview: vi.fn().mockReturnValue(of(over.overview ?? emptyOverview)),
      utilization: vi.fn().mockReturnValue(of({ window_seconds: 1, runners: [] })),
      topOffenders: vi.fn().mockReturnValue(of(over.offenders ?? { by_cost: {} })),
      toKpis: vi.fn().mockReturnValue([{ label: 'Runners', value: '0' }]),
      utilizationChart: vi.fn().mockReturnValue([]),
    };
    costs = { trends: vi.fn().mockReturnValue(of([])), trendToSeries: vi.fn().mockReturnValue([]) };
    insights = { list: vi.fn().mockReturnValue(of({ items: [], page: 1, per_page: 5, total: 0 })) };
    TestBed.overrideProvider(DashboardService, { useValue: dash });
    TestBed.overrideProvider(CostsService, { useValue: costs });
    TestBed.overrideProvider(InsightsService, { useValue: insights });
    TestBed.overrideProvider(FilterOptionsService, {
      useValue: { teams: () => of([{ value: 3, label: 'Data' }]) },
    });
    TestBed.inject(FiltersService).reset();
    fixture = TestBed.createComponent(DashboardPageComponent);
    await settle();
  }

  afterEach(() => vi.useRealTimers());

  it('shows empty states and an Add a runner link for a brand-new user', async () => {
    await setup();
    expect(el().querySelector('app-page-spinner')).toBeNull();
    expect(el().querySelector('app-error-state')).toBeNull();
    expect(text()).toContain('No runners yet');
    const a = Array.from(el().querySelectorAll('a')).find((x) => (x.textContent ?? '').includes('Add a runner'));
    expect(a?.getAttribute('href')).toBe('/runners');
  });

  it('shows the fixed-window note', async () => {
    await setup();
    expect(text()).toContain('Headline numbers use fixed windows');
  });

  it('keeps the other cards when top offenders fails', async () => {
    await setup();
    dash.topOffenders.mockReturnValue(throwError(() => new Error('boom')));
    fixture.componentInstance.retryOffenders();
    await settle();
    expect(el().querySelectorAll('app-error-state')).toHaveLength(1);
    expect(el().querySelector('app-kpi-row')).not.toBeNull();
    expect(dash.toKpis).toHaveBeenCalled();
  });

  it('retries only the failed card', async () => {
    await setup();
    dash.topOffenders.mockReturnValueOnce(throwError(() => new Error('boom')));
    fixture.componentInstance.retryOffenders();
    await settle();
    dash.overview.mockClear();
    dash.topOffenders.mockClear();
    const btn = el().querySelector('app-error-state button') as HTMLButtonElement;
    btn.click();
    await settle();
    expect(dash.topOffenders).toHaveBeenCalledTimes(1);
    expect(dash.overview).not.toHaveBeenCalled();
  });

  it('changing the team reloads overview, utilization, offenders and trend once each', async () => {
    await setup();
    for (const m of [dash.overview, dash.utilization, dash.topOffenders, costs.trends]) m.mockClear();
    fixture.componentInstance.onTeam(3);
    await settle();
    expect(dash.overview).toHaveBeenCalledTimes(1);
    expect(dash.overview.mock.calls[0][0]).toEqual({ team_ids: [3], runner_ids: [], tags: [] });
    expect(dash.utilization).toHaveBeenCalledTimes(1);
    expect(dash.topOffenders).toHaveBeenCalledTimes(1);
    expect(costs.trends).toHaveBeenCalledTimes(1);
  });

  it('does not reload the overview when only the time window changes', async () => {
    await setup();
    dash.overview.mockClear();
    dash.utilization.mockClear();
    fixture.componentInstance.onPreset('7d');
    await settle();
    expect(dash.overview).not.toHaveBeenCalled();
    expect(dash.utilization).toHaveBeenCalledTimes(1);
  });

  it('does not request windowed data for an invalid window', async () => {
    await setup();
    dash.utilization.mockClear();
    TestBed.inject(FiltersService).update({
      from: new Date('2026-12-09T00:00:00Z'),
      to: new Date('2026-12-01T00:00:00Z'),
    });
    await settle();
    expect(dash.utilization).not.toHaveBeenCalled();
    expect(text()).toContain('Start must be before end.');
  });

  it('offers a currency select when several currencies exist', async () => {
    await setup({
      overview: { ...emptyOverview, total_runners: 2 },
      offenders: {
        by_cost: {
          runners: {
            EUR: [{ id: 1, label: 'a', cost: { currency: 'EUR', amount: '5.00' }, job_count: 2 }],
            USD: [{ id: 2, label: 'b', cost: { currency: 'USD', amount: '3.00' }, job_count: 1 }],
          },
        },
      },
    });
    expect(el().querySelector('select[aria-label="Currency for cost distribution"]')).not.toBeNull();
    expect(el().querySelector('select[aria-label="Currency for top offenders"]')).not.toBeNull();
  });

  it('links View all to the insights page', async () => {
    await setup();
    const a = Array.from(el().querySelectorAll('a')).find((x) => (x.textContent ?? '').includes('View all'));
    expect(a?.getAttribute('href')).toBe('/insights');
    expect(insights.list.mock.calls[0][1]).toEqual({ page: 1, per_page: 5 });
  });
});
