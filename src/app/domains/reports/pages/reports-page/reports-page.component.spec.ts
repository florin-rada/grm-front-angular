import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '../../../../core/tokens/app-config.token';
import { ApiError } from '../../../../core/api/api-error';
import { NotificationService } from '../../../../core/services/notification.service';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { FiltersService } from '../../../../shared/services/filters.service';
import { ReportsPageComponent } from './reports-page.component';
import { ReportsService } from '../../services/reports.service';
import { ReportView } from '../../models/report.model';

type Mock = ReturnType<typeof vi.fn>;

const view = (over: Partial<ReportView> = {}): ReportView => ({
  label: 'All runners',
  totals: { job_count: 50, failure_rate: 0.1, avg_duration_seconds: 60, duration_seconds: 3000 },
  series: [{ bucket_start: '2026-12-01T00:00:00Z', job_count: 50, avg_duration_seconds: 60, status_counts: { failed: 5 } }],
  by_status: { success: 45, failed: 5 },
  by_runner: null,
  runner_count: 3,
  ...over,
});

describe('ReportsPageComponent', () => {
  let fixture: ComponentFixture<ReportsPageComponent>;
  let svc: Record<'load' | 'tags' | 'searchJobs' | 'exportJobs', Mock>;
  let notification: { error: Mock; success: Mock };
  let filterOptions: { teams: Mock; runners: Mock; tags: Mock; projects: Mock };
  const el = () => fixture.nativeElement as HTMLElement;
  const text = () => el().textContent ?? '';

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(300);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function select(label: string, value: string): void {
    const s = el().querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`);
    if (!s) throw new Error(`no select ${label}`);
    s.value = value;
    s.dispatchEvent(new Event('change'));
  }

  async function setup(loaded: ReportView = view()) {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [ReportsPageComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    svc = {
      load: vi.fn().mockReturnValue(of(loaded)),
      tags: vi.fn().mockReturnValue(of([{ key: 'docker', label: 'docker', stats: { job_count: 5, failure_rate: 0.2, avg_duration_seconds: 30 } }])),
      searchJobs: vi.fn().mockReturnValue(of({ items: [{ id: 1, name: 'build', status: 'success', runner_id: 2 }], page: 1, per_page: 25, total: 80 })),
      exportJobs: vi.fn().mockReturnValue(of(undefined)),
    };
    notification = { error: vi.fn(), success: vi.fn() };
    filterOptions = {
      teams: vi.fn().mockReturnValue(of([{ value: 3, label: 'Data' }])),
      runners: vi.fn().mockReturnValue(of([{ value: 4, label: 'runner-4' }])),
      tags: vi.fn().mockReturnValue(of([{ value: 'docker', label: 'docker' }])),
      projects: vi.fn().mockReturnValue(of([{ value: 8, label: 'g/app' }])),
    };
    TestBed.overrideProvider(ReportsService, { useValue: svc });
    TestBed.overrideProvider(NotificationService, { useValue: notification });
    TestBed.overrideProvider(FilterOptionsService, { useValue: filterOptions });
    TestBed.inject(FiltersService).reset();
    fixture = TestBed.createComponent(ReportsPageComponent);
    await settle();
  }

  afterEach(() => vi.useRealTimers());

  it('loads the summary, tags and jobs once for the all scope', async () => {
    await setup();
    expect(svc.load).toHaveBeenCalledTimes(1);
    expect(svc.load.mock.calls[0][0]).toEqual({ kind: 'all' });
    expect(svc.tags).toHaveBeenCalledTimes(1);
    expect(svc.searchJobs).toHaveBeenCalledTimes(1);
    expect(svc.searchJobs.mock.calls[0][1]).toEqual({ page: 1, per_page: 25 });
    expect(text()).toContain('Total Jobs');
    expect(text()).toContain('10%');
    expect(text()).toContain('build');
  });

  it('choosing the Runner scope and a runner loads that runner', async () => {
    await setup();
    svc.load.mockClear();
    select('Scope', 'runner');
    await settle();
    expect(svc.load).not.toHaveBeenCalled();
    expect(text()).toContain('Choose a runner');
    select('Scope entity', '4');
    await settle();
    expect(svc.load).toHaveBeenCalledTimes(1);
    expect(svc.load.mock.calls[0][0]).toEqual({ kind: 'runner', id: 4 });
    expect(svc.searchJobs.mock.calls.at(-1)?.[0].runner_ids).toEqual([4]);
  });

  it('team scope shows the breakdown table, all scope hides it', async () => {
    await setup(view({ label: 'Data', by_runner: [{ id: 1, label: 'r1', stats: { job_count: 7, failure_rate: 0.5 } }] }));
    expect(text()).not.toContain('Breakdown by Runner');
    select('Scope', 'team');
    await settle();
    select('Scope entity', '3');
    await settle();
    expect(svc.load.mock.calls.at(-1)?.[0]).toEqual({ kind: 'team', id: 3 });
    expect(text()).toContain('Breakdown by Runner');
    expect(text()).toContain('r1');
    expect(text()).toContain('50%');
    select('Scope', 'all');
    await settle();
    expect(text()).not.toContain('Breakdown by Runner');
  });

  it('does not request anything for a window over 366 days', async () => {
    await setup();
    svc.load.mockClear();
    svc.tags.mockClear();
    svc.searchJobs.mockClear();
    TestBed.inject(FiltersService).update({
      from: new Date('2025-01-01T00:00:00Z'),
      to: new Date('2026-12-01T00:00:00Z'),
    });
    await settle();
    expect(svc.load).not.toHaveBeenCalled();
    expect(svc.tags).not.toHaveBeenCalled();
    expect(svc.searchJobs).not.toHaveBeenCalled();
    expect(text()).toContain('The time window can be at most 366 days.');
  });

  it('exports and surfaces a 422 from the server', async () => {
    await setup();
    const c = fixture.componentInstance;
    c.export('csv');
    expect(svc.exportJobs).toHaveBeenCalledWith(expect.objectContaining({ bucket: c.filter().bucket, preset: '30d' }), 'csv');
    svc.exportJobs.mockReturnValue(
      throwError(() => new ApiError(422, 'validation_failed', 'export exceeds 100000 rows; narrow the filter')),
    );
    c.export('csv');
    expect(notification.error).toHaveBeenCalledWith('export exceeds 100000 rows; narrow the filter');
    expect(c.exporting()).toBe(false);
  });

  it('paginates the job explorer on the server', async () => {
    await setup();
    svc.searchJobs.mockClear();
    fixture.componentInstance.onJobsPage(2);
    await settle();
    expect(svc.searchJobs).toHaveBeenCalledTimes(1);
    expect(svc.searchJobs.mock.calls[0][1]).toEqual({ page: 2, per_page: 25 });
  });

  it('goes back to page 1 when a filter changes', async () => {
    await setup();
    fixture.componentInstance.onJobsPage(3);
    await settle();
    svc.searchJobs.mockClear();
    fixture.componentInstance.onFilterChange({ branches: ['main'] });
    await settle();
    expect(svc.searchJobs.mock.calls.at(-1)).toEqual([expect.objectContaining({ branches: ['main'] }), { page: 1, per_page: 25 }]);
  });

  it('keeps the rest of the page when only the tags card fails', async () => {
    await setup();
    svc.tags.mockReturnValue(throwError(() => new ApiError(500, 'internal', 'tags exploded')));
    fixture.componentInstance.reload();
    await settle();
    expect(text()).toContain('tags exploded');
    expect(text()).toContain('Total Jobs');
  });

  it('searches projects with a debounce when the project scope is chosen', async () => {
    await setup();
    select('Scope', 'project');
    await settle();
    filterOptions.projects.mockClear();
    const input = el().querySelector<HTMLInputElement>('input[aria-label="Search projects"]')!;
    input.value = 'ap';
    input.dispatchEvent(new Event('input'));
    input.value = 'app';
    input.dispatchEvent(new Event('input'));
    await settle();
    expect(filterOptions.projects).toHaveBeenCalledTimes(1);
    expect(filterOptions.projects).toHaveBeenCalledWith('app');
    select('Scope entity', '8');
    await settle();
    expect(svc.load.mock.calls.at(-1)?.[0]).toEqual({ kind: 'project', id: 8 });
  });
});
