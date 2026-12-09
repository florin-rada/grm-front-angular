import { TestBed, ComponentFixture } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { Router, provideRouter } from '@angular/router';
import { TeamDetailPageComponent } from './team-detail-page.component';
import { TeamsService } from '../../services/teams.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { SessionStore } from '../../../../core/services/session.store';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { ApiError } from '../../../../core/api/api-error';
import { Member, TeamRole } from '../../../../core/api/api.types';

const page = <T>(items: T[]) => ({ items, page: 1, per_page: 25, total: items.length });
const members: Member[] = [
  { user_id: 1, email: 'me@x.io', role: 'owner' },
  { user_id: 7, email: 'bob@x.io', role: 'member' },
];

describe('TeamDetailPageComponent', () => {
  let fixture: ComponentFixture<TeamDetailPageComponent>;
  let svc: Record<string, ReturnType<typeof vi.fn>>;
  let notification: { info: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };
  let router: Router;

  const setup = (role: TeamRole, isPersonal = false) => {
    svc['get'].mockReturnValue(of({ team: { id: 2, name: 'Platform', is_personal: isPersonal }, role }));
    fixture = TestBed.createComponent(TeamDetailPageComponent);
    fixture.componentRef.setInput('id', 2);
    fixture.detectChanges();
  };
  const root = () => fixture.nativeElement as HTMLElement;
  const text = () => root().textContent ?? '';
  const buttonByText = (label: string) =>
    Array.from(root().querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === label) as
      | HTMLButtonElement
      | undefined;
  const clickTab = (label: string) => {
    buttonByText(label)!.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    svc = {
      get: vi.fn(),
      listMembers: vi.fn().mockReturnValue(of(page(members))),
      listRunners: vi.fn().mockReturnValue(of(page([]))),
      remove: vi.fn().mockReturnValue(of(undefined)),
      addMember: vi.fn(),
      changeRole: vi.fn().mockReturnValue(of(undefined)),
      removeMember: vi.fn().mockReturnValue(of(undefined)),
      unassignRunner: vi.fn(),
      assignRunner: vi.fn(),
      setSharing: vi.fn(),
      update: vi.fn(),
    };
    notification = { info: vi.fn(), error: vi.fn(), success: vi.fn() };
    TestBed.configureTestingModule({
      imports: [TeamDetailPageComponent],
      providers: [
        provideRouter([]),
        { provide: TeamsService, useValue: svc },
        { provide: NotificationService, useValue: notification },
        {
          provide: FilterOptionsService,
          useValue: { runners: (teamId?: number) => of(teamId ? [{ value: 9, label: 'in-team' }] : [{ value: 9, label: 'in-team' }, { value: 10, label: 'free' }]) },
        },
      ],
    });
    TestBed.inject(SessionStore).set({ user: { id: 1 }, gitlab: {} } as never);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  it('as member: no add-member form and no delete button', () => {
    setup('member');
    expect(text()).toContain('Platform');
    expect(root().querySelector('app-add-member-form')).toBeNull();
    expect(buttonByText('Delete team')).toBeUndefined();
  });

  it('as owner: confirming delete calls remove(2) and navigates to /teams', () => {
    setup('owner');
    expect(root().querySelector('app-add-member-form')).not.toBeNull();
    buttonByText('Delete team')!.click();
    fixture.detectChanges();
    expect(text()).toContain('Delete team "Platform"? Runners that belong to no other team are deleted with their jobs.');
    const confirmBtn = Array.from(root().querySelectorAll('app-confirm-dialog button')).pop() as HTMLButtonElement;
    confirmBtn.click();
    expect(svc['remove']).toHaveBeenCalledWith(2);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/teams');
  });

  it('does not offer delete on a personal team', () => {
    setup('owner', true);
    expect(buttonByText('Delete team')).toBeUndefined();
    expect(root().querySelector('app-add-member-form')).toBeNull();
  });

  it('shows the server message inline on a 409 from addMember, without a toast', () => {
    setup('admin');
    svc['addMember'].mockReturnValue(throwError(() => new ApiError(409, 'conflict', 'user is already a member')));
    fixture.componentInstance.addMember({ email: 'a@b.c', role: 'member' });
    fixture.detectChanges();
    expect(root().querySelector('app-add-member-form [role="alert"]')?.textContent).toContain('user is already a member');
    expect(notification.error).not.toHaveBeenCalled();
  });

  it('notifies when unassigning deletes the runner', () => {
    setup('admin');
    svc['unassignRunner'].mockReturnValue(of({ runner_deleted: true }));
    fixture.componentInstance.onUnassign({ runner: { id: 9 }, is_shared: false });
    fixture.detectChanges();
    fixture.componentInstance.confirm();
    expect(svc['unassignRunner']).toHaveBeenCalledWith(2, 9);
    expect(notification.info).toHaveBeenCalledWith('Runner and its jobs were deleted because no team uses it any more.');
  });

  it('steps back one page after unassigning the only runner on the last page', () => {
    setup('admin');
    const c = fixture.componentInstance;
    svc['listRunners'].mockReturnValue(of({ items: [{ runner: { id: 9 }, is_shared: false }], page: 2, per_page: 25, total: 26 }));
    c.onRunnersPage(2);
    fixture.detectChanges();
    svc['unassignRunner'].mockReturnValue(of({ runner_deleted: false }));
    c.onUnassign({ runner: { id: 9 }, is_shared: false });
    c.confirm();
    expect(c.runnersPaging().page).toBe(1);
  });

  it('asks for confirmation before transferring ownership', () => {
    setup('owner');
    fixture.componentInstance.onRoleChange({ member: members[1], role: 'owner' });
    fixture.detectChanges();
    expect(svc['changeRole']).not.toHaveBeenCalled();
    expect(text()).toContain('Transfer ownership? You will become an admin.');
    fixture.componentInstance.confirm();
    expect(svc['changeRole']).toHaveBeenCalledWith(2, 7, 'owner');
  });

  it('changes a non-owner role without confirmation', () => {
    setup('owner');
    fixture.componentInstance.onRoleChange({ member: members[1], role: 'admin' });
    expect(svc['changeRole']).toHaveBeenCalledWith(2, 7, 'admin');
  });

  it('leaving the team navigates to /teams', () => {
    setup('admin');
    fixture.componentInstance.onRemoveMember({ user_id: 1, email: 'me@x.io', role: 'admin' });
    fixture.componentInstance.confirm();
    expect(svc['removeMember']).toHaveBeenCalledWith(2, 1);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/teams');
  });

  it('offers only runners not already in the team', () => {
    setup('admin');
    clickTab('Runners');
    expect(fixture.componentInstance.runnerOptions()).toEqual([{ value: 10, label: 'free' }]);
  });

  it('shows 403 from a role change as an error toast', () => {
    setup('owner');
    svc['changeRole'].mockReturnValue(throwError(() => new ApiError(403, 'forbidden', 'Not allowed')));
    fixture.componentInstance.onRoleChange({ member: members[1], role: 'admin' });
    expect(notification.error).toHaveBeenCalledWith('Not allowed');
  });
});
