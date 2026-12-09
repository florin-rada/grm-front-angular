import { TestBed, ComponentFixture } from '@angular/core/testing';
import { describe, it, expect, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { signal } from '@angular/core';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { SettingsPageComponent } from './settings-page.component';
import { CostModelsService } from '../../services/cost-models.service';
import { AlertRulesService } from '../../services/alert-rules.service';
import { GitlabAccessService } from '../../services/gitlab-access.service';
import { OwnershipService } from '../../services/ownership.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { TeamMembershipService } from '../../../../core/services/team-membership.service';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { ApiError } from '../../../../core/api/api-error';
import { GitlabStatus, RunnerView } from '../../../../core/api/api.types';

const page = <T>(items: T[]) => ({ items, page: 1, per_page: 25, total: items.length });
const fn = () => vi.fn();

interface Opts {
  tab?: string;
  admin?: boolean;
  gitlab?: GitlabStatus;
  runners?: RunnerView[];
  canAdminRunner?: boolean;
}

function setup(opts: Opts = {}) {
  const cost = {
    list: fn().mockReturnValue(
      of(page([{ id: 4, type: 'per_team', team_id: 2, rate: '0.05', currency: 'EUR' }])),
    ),
    create: fn(),
    update: fn(),
    remove: fn(),
  };
  const alerts = {
    list: fn().mockReturnValue(of(page([]))),
    create: fn(),
    update: fn(),
    remove: fn(),
  };
  const gitlab = {
    status: signal<GitlabStatus | null>(opts.gitlab ?? { has_pat: false }),
    savePat: fn(),
    removePat: fn(),
  };
  const ownership = {
    runners: fn().mockReturnValue(of(page(opts.runners ?? []))),
    syncCandidates: fn().mockReturnValue(of([{ user_id: 7, username: 'alice' }, { user_id: 8, username: 'bob' }])),
    setSyncUser: fn(),
  };
  const notification = { success: fn(), error: fn(), info: fn(), warn: fn() };
  const perm = {
    isSystemAdmin: fn().mockReturnValue(opts.admin ?? false),
    canAdminTeam: fn().mockReturnValue(true),
    adminTeams: fn().mockReturnValue([{ team: { id: 2, name: 'Platform' }, role: 'admin' }]),
    canAdminRunner: fn().mockReturnValue(opts.canAdminRunner ?? true),
  };
  TestBed.configureTestingModule({
    imports: [SettingsPageComponent],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap(opts.tab ? { tab: opts.tab } : {})) } },
      { provide: CostModelsService, useValue: cost },
      { provide: AlertRulesService, useValue: alerts },
      { provide: GitlabAccessService, useValue: gitlab },
      { provide: OwnershipService, useValue: ownership },
      { provide: NotificationService, useValue: notification },
      { provide: PermissionService, useValue: perm },
      {
        provide: TeamMembershipService,
        useValue: { teams: signal([{ team: { id: 2, name: 'Platform' }, role: 'admin' }]) },
      },
      {
        provide: FilterOptionsService,
        useValue: { runners: () => of([{ value: 9, label: 'build-01' }]), teams: () => of([]), tags: () => of([]) },
      },
    ],
  });
  const router = TestBed.inject(Router);
  const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  const fixture: ComponentFixture<SettingsPageComponent> = TestBed.createComponent(SettingsPageComponent);
  fixture.detectChanges();
  const el = () => fixture.nativeElement as HTMLElement;
  const text = () => el().textContent ?? '';
  const button = (label: string) =>
    Array.from(el().querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === label) as HTMLButtonElement | undefined;
  const set = (selector: string, value: string, event = 'input') => {
    const node = el().querySelector(selector) as HTMLInputElement | HTMLSelectElement;
    node.value = value;
    node.dispatchEvent(new Event(event));
    fixture.detectChanges();
  };
  return { fixture, cost, alerts, gitlab, ownership, notification, perm, navigate, el, text, button, set };
}

describe('SettingsPageComponent', () => {
  it('defaults to the cost models tab and lists models with the team name', () => {
    const t = setup();
    expect(t.cost.list).toHaveBeenCalledWith({}, { page: 1, per_page: 25 });
    expect(t.text()).toContain('Platform');
    expect(t.text()).toContain('0.05 EUR / min');
  });

  it('opens the GitLab tab from ?tab=gitlab', () => {
    const t = setup({ tab: 'gitlab' });
    expect(t.el().querySelector('#pat-token')).not.toBeNull();
    expect(t.cost.list).not.toHaveBeenCalled();
  });

  it('writes the tab back to the query string', () => {
    const t = setup();
    t.button('Alert rules')!.click();
    expect(t.navigate).toHaveBeenCalledWith([], expect.objectContaining({ queryParams: { tab: 'alert-rules' } }));
  });

  describe('cost models', () => {
    const openForm = (t: ReturnType<typeof setup>) => {
      t.button('New cost model')!.click();
      t.fixture.detectChanges();
    };
    const optionValues = (t: ReturnType<typeof setup>) =>
      Array.from(t.el().querySelectorAll('#cm-type option')).map((o) => (o as HTMLOptionElement).value);

    it('offers no global type to non-admins', () => {
      const t = setup({ admin: false });
      openForm(t);
      expect(optionValues(t)).toEqual(['per_team', 'per_runner', 'per_tag']);
    });

    it('offers global to system admins', () => {
      const t = setup({ admin: true });
      openForm(t);
      expect(optionValues(t)).toContain('global');
    });

    it('shows the 409 conflict inline', () => {
      const t = setup();
      t.cost.create.mockReturnValue(throwError(() => new ApiError(409, 'unknown', 'Conflict')));
      openForm(t);
      t.set('#cm-team', '2', 'change');
      t.set('#cm-rate', '0.05');
      t.set('#cm-currency', 'EUR');
      (t.el().querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
      t.fixture.detectChanges();
      expect(t.cost.create).toHaveBeenCalledWith({ type: 'per_team', team_id: 2, rate: '0.05', currency: 'EUR' });
      expect(t.text()).toContain('A cost model for this scope already exists.');
    });

    it('shows the server conflict message verbatim when present', () => {
      const t = setup();
      t.cost.create.mockReturnValue(throwError(() => new ApiError(409, 'conflict', 'duplicate scope for team 2')));
      openForm(t);
      t.set('#cm-team', '2', 'change');
      t.set('#cm-rate', '0.05');
      t.set('#cm-currency', 'EUR');
      (t.el().querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
      t.fixture.detectChanges();
      expect(t.text()).toContain('duplicate scope for team 2');
    });

    it('does not submit an invalid form', () => {
      const t = setup();
      openForm(t);
      t.set('#cm-rate', 'abc');
      (t.el().querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
      t.fixture.detectChanges();
      expect(t.cost.create).not.toHaveBeenCalled();
      expect(t.text()).toContain('Use a number ≥ 0 with at most 6 decimals.');
    });

    it('edits only rate and currency', () => {
      const t = setup();
      t.cost.update.mockReturnValue(of({}));
      t.button('Edit')!.click();
      t.fixture.detectChanges();
      expect(t.el().querySelector('#cm-type')).toBeNull();
      t.set('#cm-rate', '0.06');
      (t.el().querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
      expect(t.cost.update).toHaveBeenCalledWith(4, { rate: '0.06', currency: 'EUR' });
    });

    it('deletes after confirmation', () => {
      const t = setup();
      t.cost.remove.mockReturnValue(of(undefined));
      t.button('Delete')!.click();
      t.fixture.detectChanges();
      expect(t.cost.remove).not.toHaveBeenCalled();
      t.button('Delete cost model')!.click();
      expect(t.cost.remove).toHaveBeenCalledWith(4);
    });
  });

  describe('alert rules', () => {
    it('relabels the threshold by type', () => {
      const t = setup({ tab: 'alert-rules' });
      expect(t.text()).toContain('% increase');
      t.set('#ar-type', 'runner_inactivity', 'change');
      expect(t.text()).toContain('Idle hours');
      expect(t.text()).toContain('You get one digest email per evaluation run.');
    });

    it('toggling enabled saves immediately with team and threshold', () => {
      const t = setup({ tab: 'alert-rules' });
      t.alerts.list.mockReturnValue(of(page([{ id: 3, type: 'cost_spike', team_id: null, threshold: '20', enabled: true }])));
      t.alerts.update.mockReturnValue(of({}));
      t.fixture.componentInstance.reloadAlertRules();
      t.fixture.detectChanges();
      const box = t.el().querySelector('input[aria-label="Enabled"]') as HTMLInputElement;
      box.click();
      expect(t.alerts.update).toHaveBeenCalledWith(3, { enabled: false, team_id: null, threshold: '20' });
      expect(t.text()).toContain('All my teams');
    });
  });

  describe('gitlab access', () => {
    it('shows read-only OAuth status', () => {
      const t = setup({ tab: 'gitlab', gitlab: { has_oauth: true } });
      expect(t.text()).toContain('Signed in with GitLab (read-only)');
    });

    it('shows the stored token instance', () => {
      const t = setup({ tab: 'gitlab', gitlab: { has_pat: true, pat_instance_url: 'https://gitlab.example.com' } });
      expect(t.text()).toContain('Personal access token stored for https://gitlab.example.com');
      expect(t.text()).toContain('Editing runners needs a token with the api scope.');
    });

    it('uses a password field with autocomplete off', () => {
      const t = setup({ tab: 'gitlab' });
      const input = t.el().querySelector('#pat-token') as HTMLInputElement;
      expect(input.type).toBe('password');
      expect(input.getAttribute('autocomplete')).toBe('off');
      expect((t.el().querySelector('#pat-instance-url') as HTMLInputElement).value).toBe('https://gitlab.com');
    });

    it('shows a rejected token under the field and clears the input', () => {
      const t = setup({ tab: 'gitlab' });
      t.gitlab.savePat.mockReturnValue(throwError(() => new ApiError(422, 'validation_failed', 'token rejected by GitLab')));
      t.set('#pat-token', 'glpat-secret');
      (t.el().querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
      t.fixture.detectChanges();
      expect(t.gitlab.savePat).toHaveBeenCalledWith({ instance_url: 'https://gitlab.com', token: 'glpat-secret' });
      expect(t.text()).toContain('token rejected by GitLab');
      expect((t.el().querySelector('#pat-token') as HTMLInputElement).value).toBe('');
      expect(t.el().innerHTML).not.toContain('glpat-secret');
    });

    it('clears the token and confirms after a successful save', () => {
      const t = setup({ tab: 'gitlab' });
      t.gitlab.savePat.mockReturnValue(of(undefined));
      t.set('#pat-token', 'glpat-secret');
      (t.el().querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
      t.fixture.detectChanges();
      expect((t.el().querySelector('#pat-token') as HTMLInputElement).value).toBe('');
      expect(t.notification.success).toHaveBeenCalled();
    });

    it('removes the token after confirmation', () => {
      const t = setup({ tab: 'gitlab', gitlab: { has_pat: true, pat_instance_url: 'https://gitlab.com' } });
      t.gitlab.removePat.mockReturnValue(of(undefined));
      t.button('Remove token')!.click();
      t.fixture.detectChanges();
      expect(t.gitlab.removePat).not.toHaveBeenCalled();
      t.button('Remove')!.click();
      expect(t.gitlab.removePat).toHaveBeenCalled();
    });
  });

  describe('ownership', () => {
    const runner: RunnerView = {
      id: 5,
      gitlab_runner_id: 50,
      description: 'build-01',
      sync_user_id: 7,
      teams: [{ id: 2, name: 'Platform', is_shared: false }, { id: 3, name: 'Data', is_shared: true }],
    };

    it('lists teams with badges and candidates in the sync user select', () => {
      const t = setup({ tab: 'ownership', runners: [runner] });
      expect(t.text()).toContain('Platform');
      expect(t.text()).toContain('exclusive');
      expect(t.text()).toContain('shared');
      const options = Array.from(t.el().querySelectorAll('select[aria-label^="Sync user"] option')).map((o) => o.textContent?.trim());
      expect(options).toEqual(['alice', 'bob']);
    });

    it('sets the sync user', () => {
      const t = setup({ tab: 'ownership', runners: [runner] });
      t.ownership.setSyncUser.mockReturnValue(of(undefined));
      t.set('select[aria-label^="Sync user"]', '8', 'change');
      expect(t.ownership.setSyncUser).toHaveBeenCalledWith(5, 8);
    });

    it('is read-only without admin rights', () => {
      const t = setup({ tab: 'ownership', runners: [runner], canAdminRunner: false });
      expect(t.el().querySelector('select[aria-label^="Sync user"]')).toBeNull();
      expect(t.text()).toContain('User #7');
    });

    it('loads no member lists for a read-only viewer', () => {
      const t = setup({ tab: 'ownership', runners: [runner, { ...runner, id: 6 }], canAdminRunner: false });
      expect(t.ownership.syncCandidates).not.toHaveBeenCalled();
    });

    it('loads member lists only for runners the user can administer', () => {
      const t = setup({ tab: 'ownership', runners: [runner, { ...runner, id: 6 }], canAdminRunner: true });
      expect(t.ownership.syncCandidates).toHaveBeenCalledTimes(2);
    });
  });
});
