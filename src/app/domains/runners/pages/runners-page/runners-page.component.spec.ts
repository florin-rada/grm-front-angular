import { TestBed, ComponentFixture } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { provideRouter } from '@angular/router';
import { RunnersPageComponent } from './runners-page.component';
import { RunnersService } from '../../services/runners.service';
import { RunnerInsightsService } from '../../services/runner-insights.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { SessionStore } from '../../../../core/services/session.store';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { ApiError } from '../../../../core/api/api-error';
import { RunnerView } from '../../../../core/api/api.types';

const runner = (over: Partial<RunnerView> = {}): RunnerView => ({
  id: 1,
  gitlab_runner_id: 11,
  description: 'build-01',
  status: 'online',
  paused: false,
  runner_type: 'group_type',
  tags: ['docker'],
  teams: [{ id: 1, name: 'Platform' }, { id: 2, name: 'Data' }],
  sync_active: true,
  contacted_at: new Date().toISOString(),
  ...over,
});
const page = (items: RunnerView[]) => ({ items, page: 1, per_page: 25, total: items.length });

describe('RunnersPageComponent', () => {
  let fixture: ComponentFixture<RunnersPageComponent>;
  let svc: Record<'list' | 'update' | 'pause' | 'resume' | 'latestJobs' | 'listFromGitlab' | 'register', ReturnType<typeof vi.fn>>;
  let perm: { canAdminRunner: ReturnType<typeof vi.fn>; adminTeams: ReturnType<typeof vi.fn> };
  let insights: { open: ReturnType<typeof vi.fn>; resolve: ReturnType<typeof vi.fn> };
  const el = () => fixture.nativeElement as HTMLElement;
  const text = () => el().textContent ?? '';
  const buttonByText = (label: string) =>
    Array.from(el().querySelectorAll('button')).find((b) => (b.textContent ?? '').includes(label));

  function setup(opts: { items?: RunnerView[]; admin?: boolean; hasPat?: boolean } = {}): void {
    svc = {
      list: vi.fn().mockReturnValue(of(page(opts.items ?? [runner()]))),
      update: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      latestJobs: vi.fn().mockReturnValue(of([])),
      listFromGitlab: vi.fn().mockReturnValue(of([])),
      register: vi.fn(),
    };
    perm = {
      canAdminRunner: vi.fn().mockReturnValue(opts.admin ?? true),
      adminTeams: vi.fn().mockReturnValue([]),
    };
    insights = { open: vi.fn().mockReturnValue(of([])), resolve: vi.fn() };
    TestBed.configureTestingModule({
      imports: [RunnersPageComponent],
      providers: [
        provideRouter([]),
        { provide: RunnersService, useValue: svc },
        { provide: RunnerInsightsService, useValue: insights },
        { provide: PermissionService, useValue: perm },
        { provide: FilterOptionsService, useValue: { teams: () => of([{ value: 3, label: 'Data' }]) } },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() } },
      ],
    });
    TestBed.inject(SessionStore).set({ user: { id: 1 }, gitlab: { has_pat: opts.hasPat ?? true } } as never);
    fixture = TestBed.createComponent(RunnersPageComponent);
    fixture.detectChanges();
  }

  it('loads page 1 with 25 per page and shows name and joined teams', () => {
    setup();
    expect(svc.list).toHaveBeenCalledWith({}, { page: 1, per_page: 25 });
    expect(text()).toContain('build-01');
    expect(text()).toContain('Platform, Data');
  });

  it('changing the filter resets the page to 1', () => {
    setup();
    const c = fixture.componentInstance;
    c.onPageChange(3);
    expect(svc.list).toHaveBeenLastCalledWith({}, { page: 3, per_page: 25 });
    c.onFilterChange({ team_id: 3 });
    expect(svc.list).toHaveBeenLastCalledWith({ team_id: 3 }, { page: 1, per_page: 25 });
  });

  it('member: drawer has no Pause button and no edit form', () => {
    setup({ admin: false });
    fixture.componentInstance.select(runner());
    fixture.detectChanges();
    expect(buttonByText('Pause runner')).toBeUndefined();
    expect(el().querySelector('app-runner-edit-form')).toBeNull();
    expect(text()).toContain('View details');
  });

  it('admin without a PAT sees disabled write controls with a hint', () => {
    setup({ hasPat: false });
    fixture.componentInstance.select(runner());
    fixture.detectChanges();
    expect(buttonByText('Pause runner')?.disabled).toBe(true);
    expect(text()).toContain('personal access token');
  });

  it('admin: a 422 on save shows the message and leaves the table row unchanged', () => {
    setup();
    const msg = 'GitLab refused: a token with the api scope is needed';
    svc.update.mockReturnValue(throwError(() => new ApiError(422, 'validation_failed', msg)));
    const c = fixture.componentInstance;
    c.select(runner());
    c.onSave({ id: 1, patch: { description: 'new' } });
    fixture.detectChanges();
    expect(svc.update).toHaveBeenCalledWith(1, { description: 'new' });
    expect(text()).toContain(msg);
    expect(text()).toContain('build-01');
    expect(text()).not.toContain('new');
  });

  it('admin: a 412 on save links to the GitLab settings tab', () => {
    setup();
    svc.update.mockReturnValue(throwError(() => new ApiError(412, 'gitlab_credentials_missing', 'Add a token')));
    const c = fixture.componentInstance;
    c.select(runner());
    c.onSave({ id: 1, patch: { locked: true } });
    fixture.detectChanges();
    const link = Array.from(el().querySelectorAll('a')).find((a) => a.textContent?.includes('Open settings'));
    expect(link?.getAttribute('href')).toBe('/settings?tab=gitlab');
  });

  it('pause updates the row from the response only', () => {
    setup();
    let respond!: (r: RunnerView) => void;
    svc.pause.mockReturnValue({
      subscribe: (o: { next: (r: RunnerView) => void }) => {
        respond = o.next;
        return { unsubscribe: () => undefined };
      },
    });
    const c = fixture.componentInstance;
    c.select(runner());
    c.onPauseToggle({ id: 1, paused: true });
    fixture.detectChanges();
    expect(svc.pause).toHaveBeenCalledWith(1);
    expect(el().querySelector('tbody')?.textContent).toContain('Online');
    respond(runner({ paused: true }));
    fixture.detectChanges();
    expect(el().querySelector('tbody')?.textContent).toContain('Paused');
  });

  it('resume calls resume', () => {
    setup();
    svc.resume.mockReturnValue(of(runner()));
    fixture.componentInstance.onPauseToggle({ id: 1, paused: false });
    expect(svc.resume).toHaveBeenCalledWith(1);
  });

  it('register dialog disables runners that are already registered', () => {
    setup();
    svc.listFromGitlab.mockReturnValue(
      of([
        { id: 5, description: 'fresh', registered_runner_id: null },
        { id: 6, description: 'taken', registered_runner_id: 9 },
      ]),
    );
    fixture.componentInstance.openRegister();
    fixture.detectChanges();
    const radios = el().querySelectorAll<HTMLInputElement>('input[type=radio]');
    expect(radios.length).toBe(2);
    expect(radios[0].disabled).toBe(false);
    expect(radios[1].disabled).toBe(true);
    expect(text()).toContain('Already registered');
  });

  it('register dialog offers only admin teams plus Personal team', () => {
    setup();
    perm.adminTeams.mockReturnValue([
      { team: { id: 2, name: 'Platform' }, role: 'admin' },
      { team: { id: 7, name: 'Data' }, role: 'owner' },
    ]);
    fixture.componentInstance.openRegister();
    fixture.detectChanges();
    const options = Array.from(el().querySelectorAll<HTMLOptionElement>('#register-team option')).map((o) => o.textContent?.trim());
    expect(options).toEqual(['Personal team', 'Platform', 'Data']);
  });

  it('registers the chosen runner and reloads the list', () => {
    setup();
    svc.register.mockReturnValue(of(runner({ id: 9 })));
    fixture.componentInstance.openRegister();
    fixture.componentInstance.onRegister({ gitlab_runner_id: 5, team_id: null, is_shared: false });
    expect(svc.register).toHaveBeenCalledWith({ gitlab_runner_id: 5, team_id: null, is_shared: false });
    expect(svc.list).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.registerOpen()).toBe(false);
  });

  it('empty list shows the invitation with an Add runner button', () => {
    setup({ items: [] });
    expect(text()).toContain('No runners yet. Add one from GitLab.');
    expect(buttonByText('Add runner')).toBeDefined();
  });

  it('resolve failures 404 and 422 are surfaced as error notifications', () => {
    setup();
    const n = TestBed.inject(NotificationService) as unknown as { error: ReturnType<typeof vi.fn> };
    insights.resolve.mockReturnValue(throwError(() => new ApiError(404, 'not_found', 'gone')));
    fixture.componentInstance.select(runner());
    fixture.componentInstance.onResolveInsight(4);
    insights.resolve.mockReturnValue(throwError(() => new ApiError(422, 'validation_failed', 'bad')));
    fixture.componentInstance.onResolveInsight(4);
    expect(n.error).toHaveBeenCalledWith('gone');
    expect(n.error).toHaveBeenCalledWith('bad');
  });

  it('a 412 from the GitLab runner list shows the Open settings link in the dialog', () => {
    setup();
    svc.listFromGitlab.mockReturnValue(throwError(() => new ApiError(412, 'gitlab_credentials_missing', 'Add a token')));
    fixture.componentInstance.openRegister();
    fixture.detectChanges();
    const link = Array.from(el().querySelectorAll('a')).find((a) => a.textContent?.includes('Open settings'));
    expect(link?.getAttribute('href')).toBe('/settings?tab=gitlab');
  });
});
