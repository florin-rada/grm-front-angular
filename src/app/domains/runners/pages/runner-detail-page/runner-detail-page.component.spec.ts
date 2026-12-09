import { TestBed, ComponentFixture } from '@angular/core/testing';
import { describe, it, expect, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { RunnerDetailPageComponent } from './runner-detail-page.component';
import { RunnersService } from '../../services/runners.service';
import { RunnerJobsService } from '../../services/runner-jobs.service';
import { RunnerInsightsService } from '../../services/runner-insights.service';
import { ReportsService } from '../../../reports';
import { NotificationService } from '../../../../core/services/notification.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { SessionStore } from '../../../../core/services/session.store';
import { FiltersService } from '../../../../shared/services/filters.service';
import { ApiError } from '../../../../core/api/api-error';
import { RunnerView } from '../../../../core/api/api.types';

type Mock = ReturnType<typeof vi.fn>;

const runner = (over: Partial<RunnerView> = {}): RunnerView => ({
  id: 4,
  gitlab_runner_id: 44,
  description: 'build-04',
  status: 'online',
  paused: false,
  tags: ['docker'],
  teams: [{ id: 1, name: 'Platform' }],
  sync_active: true,
  ...over,
});
const page = <T>(items: T[]) => ({ items, page: 1, per_page: 25, total: items.length });

describe('RunnerDetailPageComponent', () => {
  let fixture: ComponentFixture<RunnerDetailPageComponent>;
  let runners: Record<'get' | 'update' | 'pause' | 'resume', Mock>;
  let jobs: Record<'search' | 'listPipelines' | 'getPipeline', Mock>;
  let insights: Record<'open' | 'resolve', Mock>;
  let reports: { load: Mock };
  let perm: { canAdminRunner: Mock };
  const el = () => fixture.nativeElement as HTMLElement;
  const text = () => el().textContent ?? '';
  const tab = (label: string) =>
    Array.from(el().querySelectorAll<HTMLButtonElement>('[role="tab"]')).find((b) => (b.textContent ?? '').trim() === label)!;
  const btn = (label: string) =>
    Array.from(el().querySelectorAll('button')).find((b) => (b.textContent ?? '').includes(label));

  function setup(opts: { get?: Mock; admin?: boolean; hasPat?: boolean } = {}): void {
    runners = {
      get: opts.get ?? vi.fn().mockReturnValue(of(runner())),
      update: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
    };
    jobs = {
      search: vi.fn().mockReturnValue(of(page([{ id: 1, name: 'compile', status: 'success', stage: 'build' }]))),
      listPipelines: vi.fn().mockReturnValue(of(page([{ id: 12, iid: 7, status: 'failed', ref: 'main' }]))),
      getPipeline: vi.fn().mockReturnValue(of({ pipeline: { id: 12, iid: 7 }, project: null, jobs: [] })),
    };
    insights = { open: vi.fn().mockReturnValue(of([])), resolve: vi.fn() };
    reports = {
      load: vi.fn().mockReturnValue(
        of({
          label: 'build-04',
          totals: { job_count: 10, failure_rate: 0.2, avg_duration_seconds: 30, duration_seconds: 300 },
          series: [{ bucket_start: '2026-12-01T00:00:00Z', job_count: 10, status_counts: { failed: 2 } }],
          by_status: {},
          by_runner: null,
          runner_count: 1,
        }),
      ),
    };
    perm = { canAdminRunner: vi.fn().mockReturnValue(opts.admin ?? true) };
    TestBed.configureTestingModule({
      imports: [RunnerDetailPageComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: RunnersService, useValue: runners },
        { provide: RunnerJobsService, useValue: jobs },
        { provide: RunnerInsightsService, useValue: insights },
        { provide: ReportsService, useValue: reports },
        { provide: PermissionService, useValue: perm },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() } },
      ],
    });
    TestBed.inject(SessionStore).set({ user: { id: 1 }, gitlab: { has_pat: opts.hasPat ?? true } } as never);
    fixture = TestBed.createComponent(RunnerDetailPageComponent);
    fixture.componentRef.setInput('id', 4);
    fixture.detectChanges();
  }

  it('loads runner 4 and shows its display name and the first jobs page', () => {
    setup();
    expect(runners.get).toHaveBeenCalledWith(4);
    expect(el().querySelector('h1')?.textContent).toContain('build-04');
    expect(jobs.search).toHaveBeenCalledWith(4, { order: 'desc' }, { page: 1, per_page: 25 });
    expect(text()).toContain('compile');
  });

  it('shows a not-found state with a link back to runners on 404', () => {
    setup({ get: vi.fn().mockReturnValue(throwError(() => new ApiError(404, 'not_found', 'nope'))) });
    expect(text()).toContain('Runner not found or not visible to you.');
    expect(el().querySelector('a[href="/runners"]')).not.toBeNull();
    expect(jobs.search).not.toHaveBeenCalled();
  });

  it('offers the four tabs and loads pipelines lazily', () => {
    setup();
    expect(Array.from(el().querySelectorAll('[role="tab"]')).map((t) => t.textContent?.trim())).toEqual([
      'Jobs',
      'Pipelines',
      'Insights',
      'Report',
    ]);
    expect(jobs.listPipelines).not.toHaveBeenCalled();
    tab('Pipelines').click();
    fixture.detectChanges();
    expect(jobs.listPipelines).toHaveBeenCalledTimes(1);
    expect(jobs.listPipelines).toHaveBeenCalledWith(4, {}, { page: 1, per_page: 25 });
  });

  it('opens the pipeline drawer and loads the detail when a row is clicked', () => {
    setup();
    tab('Pipelines').click();
    fixture.detectChanges();
    el().querySelector<HTMLElement>('tbody tr')!.click();
    fixture.detectChanges();
    expect(jobs.getPipeline).toHaveBeenCalledWith(12);
    expect(text()).toContain('Pipeline #7');
  });

  it('report tab requests the report with the shared filter window', () => {
    setup();
    tab('Report').click();
    fixture.detectChanges();
    const f = TestBed.inject(FiltersService).filter();
    expect(reports.load).toHaveBeenCalledTimes(1);
    const [scope, filter] = reports.load.mock.calls[0];
    expect(scope).toEqual({ kind: 'runner', id: 4 });
    expect(filter.to.getTime() - filter.from.getTime()).toBe(f.to.getTime() - f.from.getTime());
    expect(Math.abs(filter.to.getTime() - f.to.getTime())).toBeLessThan(10_000);
    expect(text()).toContain('Failure Rate');
  });

  it('an invalid filter window clears the report so no stale data shows beside the error', () => {
    setup();
    tab('Report').click();
    fixture.detectChanges();
    expect(fixture.componentInstance.report().state).toBe('success');
    const f = TestBed.inject(FiltersService);
    f.update({ from: new Date('2026-12-09T00:00:00Z'), to: new Date('2026-12-01T00:00:00Z') });
    fixture.detectChanges();
    expect(fixture.componentInstance.report().state).toBe('idle');
    expect(text()).toContain('Start must be before end.');
  });

  it('does not refetch the report after a pause or a tab round trip', () => {
    setup();
    tab('Report').click();
    fixture.detectChanges();
    expect(reports.load).toHaveBeenCalledTimes(1);
    runners.pause.mockReturnValue(of(runner({ paused: true })));
    btn('Pause runner')!.click();
    fixture.detectChanges();
    tab('Jobs').click();
    fixture.detectChanges();
    tab('Report').click();
    fixture.detectChanges();
    expect(reports.load).toHaveBeenCalledTimes(1);
  });

  it('retries a failed insights load', () => {
    setup();
    insights.open.mockReturnValueOnce(throwError(() => new Error('boom')));
    tab('Insights').click();
    fixture.detectChanges();
    expect(text()).toContain('boom');
    insights.open.mockReturnValue(of([]));
    btn('Retry')!.click();
    fixture.detectChanges();
    expect(insights.open).toHaveBeenCalledTimes(2);
  });

  it('shows the server message when resolving an insight is forbidden', () => {
    setup();
    insights.resolve.mockReturnValue(throwError(() => new ApiError(403, 'forbidden', 'Not allowed')));
    fixture.componentInstance.onResolveInsight(9);
    expect(TestBed.inject(NotificationService).error).toHaveBeenCalledWith('Not allowed');
  });

  it('loads open insights on the Insights tab', () => {
    setup();
    tab('Insights').click();
    fixture.detectChanges();
    expect(insights.open).toHaveBeenCalledWith(4);
  });

  it('hides write actions without admin rights', () => {
    setup({ admin: false });
    expect(btn('Pause runner')).toBeUndefined();
  });

  it('disables pause with the hint when there is no PAT', () => {
    setup({ hasPat: false });
    expect(text()).toContain('Add a GitLab personal access token in Settings to edit or pause runners.');
    expect((btn('Pause runner') as HTMLButtonElement).disabled).toBe(true);
  });

  it('pauses through the service and shows the server response', () => {
    setup();
    runners.pause.mockReturnValue(of(runner({ paused: true })));
    btn('Pause runner')!.click();
    fixture.detectChanges();
    expect(runners.pause).toHaveBeenCalledWith(4);
    expect(btn('Resume runner')).toBeDefined();
  });
});
