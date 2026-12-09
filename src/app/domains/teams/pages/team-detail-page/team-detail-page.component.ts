import { ChangeDetectionStrategy, Component, OnChanges, WritableSignal, computed, numberAttribute, signal, viewChild, Input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Subject, catchError, forkJoin, of, switchMap } from 'rxjs';
import { ApiError, errorMessage } from '../../../../core/api/api-error';
import {
  AddMemberInput,
  DEFAULT_PAGE,
  Member,
  Page,
  PageRequest,
  TeamInput,
  TeamRole,
  TeamRunner,
  TeamWithRole,
} from '../../../../core/api/api.types';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { NotificationService } from '../../../../core/services/notification.service';
import { SessionStore } from '../../../../core/services/session.store';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { FilterOption } from '../../../../shared/models/filter.model';
import { AsyncData, asyncIdle } from '../../../../shared/models/loading-state.model';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { ConfirmDialogComponent } from '../../../../shared/ui/modals/confirm-dialog.component';
import { ModalComponent } from '../../../../shared/ui/modals/modal.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { PaginationComponent } from '../../../../shared/ui/tables/pagination.component';
import { TabsComponent, TabItem } from '../../../../shared/ui/tabs/tabs.component';
import { toAsyncData } from '../../../../shared/utils/async-state';
import { AddMemberFormComponent } from '../../components/add-member-form/add-member-form.component';
import { AssignRunnerFormComponent, AssignRunnerEvent } from '../../components/assign-runner-form/assign-runner-form.component';
import { MembersTableComponent, RoleChange } from '../../components/members-table/members-table.component';
import { TeamFormComponent } from '../../components/team-form/team-form.component';
import { TeamRunnersTableComponent } from '../../components/team-runners-table/team-runners-table.component';
import { TeamRulesService } from '../../services/team-rules.service';
import { TeamsService } from '../../services/teams.service';

type Pending =
  | { kind: 'delete' }
  | { kind: 'transfer'; member: Member }
  | { kind: 'remove'; member: Member }
  | { kind: 'unassign'; runner: TeamRunner };

const TABS: TabItem[] = [
  { key: 'members', label: 'Members' },
  { key: 'runners', label: 'Runners' },
];
const SHOWN_STATUSES = new Set([403, 404, 409, 422]);

@Component({
  selector: 'app-team-detail-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    PageContainerComponent,
    ErrorStateComponent,
    ButtonComponent,
    ModalComponent,
    ConfirmDialogComponent,
    TabsComponent,
    PaginationComponent,
    TeamFormComponent,
    MembersTableComponent,
    AddMemberFormComponent,
    TeamRunnersTableComponent,
    AssignRunnerFormComponent,
  ],
  templateUrl: './team-detail-page.component.html',
})
export class TeamDetailPageComponent implements OnChanges {
  private readonly team$ = new Subject<void>();
  private readonly members$ = new Subject<void>();
  private readonly runners$ = new Subject<void>();
  private readonly options$ = new Subject<void>();

  @Input({ transform: numberAttribute }) id!: number;

  readonly tabs = TABS;
  readonly appPaths = APP_PATHS;
  readonly tab = signal<'members' | 'runners'>('members');

  readonly team = signal<AsyncData<TeamWithRole>>(asyncIdle());
  readonly members = signal<AsyncData<Page<Member>>>(asyncIdle());
  readonly membersPaging = signal<PageRequest>({ ...DEFAULT_PAGE });
  readonly runners = signal<AsyncData<Page<TeamRunner>>>(asyncIdle());
  readonly runnersPaging = signal<PageRequest>({ ...DEFAULT_PAGE });
  readonly runnerOptions = signal<FilterOption[]>([]);

  readonly editing = signal(false);
  readonly editValue = signal<TeamInput | null>(null);
  readonly saving = signal(false);
  readonly editError = signal<string | null>(null);
  readonly pending = signal<Pending | null>(null);
  readonly confirmBusy = signal(false);
  readonly addBusy = signal(false);
  readonly addError = signal<string | null>(null);
  readonly assignBusy = signal(false);
  readonly assignError = signal<string | null>(null);
  readonly busyUserId = signal<number | null>(null);

  private readonly addForm = viewChild(AddMemberFormComponent);
  private readonly assignForm = viewChild(AssignRunnerFormComponent);

  readonly role = computed<TeamRole | null>(() => this.team().data?.role ?? null);
  readonly teamInfo = computed(() => this.team().data?.team ?? null);
  readonly callerUserId = computed(() => this.session.user()?.id ?? null);
  readonly canEdit = computed(() => !!this.teamInfo() && this.rules.canEditTeam(this.teamInfo()!, this.role()));
  readonly canDelete = computed(() => !!this.teamInfo() && this.rules.canDeleteTeam(this.teamInfo()!, this.role()));
  readonly canAddMembers = computed(() => !!this.teamInfo() && this.rules.canAddMembers(this.teamInfo()!, this.role()));
  readonly canManageRunners = computed(() => this.role() === 'admin' || this.role() === 'owner');

  readonly confirmTitle = computed(() => {
    switch (this.pending()?.kind) {
      case 'delete':
        return 'Delete team';
      case 'transfer':
        return 'Transfer ownership';
      case 'remove':
        return this.isSelf(this.pendingMember()) ? 'Leave team' : 'Remove member';
      case 'unassign':
        return 'Unassign runner';
      default:
        return '';
    }
  });

  readonly confirmMessage = computed(() => {
    const p = this.pending();
    switch (p?.kind) {
      case 'delete':
        return `Delete team "${this.teamInfo()?.name ?? ''}"? Runners that belong to no other team are deleted with their jobs.`;
      case 'transfer':
        return 'Transfer ownership? You will become an admin.';
      case 'remove':
        return this.isSelf(p.member)
          ? `Leave team "${this.teamInfo()?.name ?? ''}"?`
          : `Remove ${p.member.email || p.member.username || 'this member'} from the team?`;
      case 'unassign':
        return 'Unassign this runner from the team? If no other team uses it, it is deleted with its jobs.';
      default:
        return '';
    }
  });

  readonly confirmLabel = computed(() => {
    switch (this.pending()?.kind) {
      case 'delete':
        return 'Delete team';
      case 'transfer':
        return 'Transfer ownership';
      case 'remove':
        return this.isSelf(this.pendingMember()) ? 'Leave' : 'Remove';
      case 'unassign':
        return 'Unassign';
      default:
        return 'Confirm';
    }
  });

  constructor(
    private readonly teamsService: TeamsService,
    private readonly rules: TeamRulesService,
    private readonly notification: NotificationService,
    private readonly router: Router,
    private readonly session: SessionStore,
    private readonly filterOptions: FilterOptionsService,
  ) {
    this.team$
      .pipe(
        switchMap(() => toAsyncData(this.teamsService.get(this.id))),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.team.set(d));
    this.members$
      .pipe(
        switchMap(() => toAsyncData(this.teamsService.listMembers(this.id, this.membersPaging()))),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.members.set(d));
    this.runners$
      .pipe(
        switchMap(() => toAsyncData(this.teamsService.listRunners(this.id, this.runnersPaging()))),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.runners.set(d));
    this.options$
      .pipe(
        switchMap(() =>
          forkJoin([
            this.filterOptions.runners(),
            this.filterOptions.runners(this.id),
          ]).pipe(catchError(() => of([[], []] as FilterOption[][]))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(([all, inTeam]) => {
        const taken = new Set(inTeam.map((o) => o.value));
        this.runnerOptions.set(all.filter((o) => !taken.has(o.value)));
      });
  }

  ngOnChanges(): void {
    this.membersPaging.set({ ...DEFAULT_PAGE });
    this.runnersPaging.set({ ...DEFAULT_PAGE });
    this.team$.next();
    this.members$.next();
    this.runners$.next();
    this.options$.next();
  }

  reloadTeam(): void {
    this.team$.next();
  }

  reloadMembers(): void {
    this.members$.next();
  }

  reloadRunners(): void {
    this.runners$.next();
  }

  onTab(key: string): void {
    this.tab.set(key === 'runners' ? 'runners' : 'members');
  }

  onMembersPage(page: number): void {
    this.membersPaging.update((p) => ({ ...p, page }));
    this.reloadMembers();
  }

  onMembersPageSize(perPage: number): void {
    this.membersPaging.set({ page: 1, per_page: perPage });
    this.reloadMembers();
  }

  onRunnersPage(page: number): void {
    this.runnersPaging.update((p) => ({ ...p, page }));
    this.reloadRunners();
  }

  onRunnersPageSize(perPage: number): void {
    this.runnersPaging.set({ page: 1, per_page: perPage });
    this.reloadRunners();
  }

  // ---- edit
  openEdit(): void {
    this.editError.set(null);
    this.editValue.set({ name: this.teamInfo()?.name ?? '', description: this.teamInfo()?.description ?? '' });
    this.editing.set(true);
  }

  closeEdit(): void {
    if (!this.saving()) this.editing.set(false);
  }

  saveEdit(input: TeamInput): void {
    this.saving.set(true);
    this.editError.set(null);
    this.teamsService.update(this.id, input).subscribe({
      next: () => {
        this.saving.set(false);
        this.editing.set(false);
        this.notification.success('Team updated.');
        this.reloadTeam();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.editError.set(errorMessage(err));
      },
    });
  }

  // ---- members
  addMember(input: AddMemberInput): void {
    this.addBusy.set(true);
    this.addError.set(null);
    this.teamsService.addMember(this.id, input).subscribe({
      next: () => {
        this.addBusy.set(false);
        this.addForm()?.reset();
        this.notification.success('Member added.');
        this.reloadMembers();
        this.reloadTeam();
      },
      error: (err: unknown) => {
        this.addBusy.set(false);
        this.addError.set(errorMessage(err));
      },
    });
  }

  onRoleChange(change: RoleChange): void {
    if (change.role === 'owner') {
      this.pending.set({ kind: 'transfer', member: change.member });
      return;
    }
    this.applyRole(change.member, change.role);
  }

  onRemoveMember(member: Member): void {
    this.pending.set({ kind: 'remove', member });
  }

  private applyRole(member: Member, role: TeamRole, done?: () => void): void {
    this.busyUserId.set(member.user_id ?? null);
    this.teamsService.changeRole(this.id, member.user_id as number, role).subscribe({
      next: () => {
        this.busyUserId.set(null);
        done?.();
        this.notification.success('Role updated.');
        this.reloadMembers();
        this.reloadTeam();
      },
      error: (err: unknown) => {
        this.busyUserId.set(null);
        done?.();
        this.fail(err);
        this.reloadMembers();
      },
    });
  }

  // ---- runners
  assign(e: AssignRunnerEvent): void {
    this.assignBusy.set(true);
    this.assignError.set(null);
    this.teamsService.assignRunner(this.id, e.runnerId, e.isShared).subscribe({
      next: () => {
        this.assignBusy.set(false);
        this.assignForm()?.reset();
        this.notification.success('Runner assigned.');
        this.reloadRunners();
        this.options$.next();
      },
      error: (err: unknown) => {
        this.assignBusy.set(false);
        this.assignError.set(errorMessage(err));
      },
    });
  }

  toggleSharing(row: TeamRunner): void {
    const runnerId = row.runner?.id;
    if (runnerId === undefined) return;
    this.teamsService.setSharing(this.id, runnerId, !row.is_shared).subscribe({
      next: () => {
        this.notification.success('Sharing updated.');
        this.reloadRunners();
      },
      error: (err: unknown) => this.fail(err),
    });
  }

  onUnassign(runner: TeamRunner): void {
    this.pending.set({ kind: 'unassign', runner });
  }

  // ---- delete + confirm
  askDelete(): void {
    this.pending.set({ kind: 'delete' });
  }

  cancelConfirm(): void {
    if (!this.confirmBusy()) this.pending.set(null);
  }

  confirm(): void {
    const p = this.pending();
    if (!p) return;
    this.confirmBusy.set(true);
    const finish = () => {
      this.confirmBusy.set(false);
      this.pending.set(null);
    };
    switch (p.kind) {
      case 'delete':
        this.teamsService.remove(this.id).subscribe({
          next: () => {
            finish();
            this.notification.success('Team deleted.');
            void this.router.navigateByUrl(APP_PATHS.teams);
          },
          error: (err: unknown) => {
            finish();
            this.fail(err);
          },
        });
        break;
      case 'transfer':
        this.applyRole(p.member, 'owner', finish);
        break;
      case 'remove':
        this.teamsService.removeMember(this.id, p.member.user_id as number).subscribe({
          next: () => {
            finish();
            if (this.isSelf(p.member)) {
              this.notification.success('You left the team.');
              void this.router.navigateByUrl(APP_PATHS.teams);
            } else {
              this.notification.success('Member removed.');
              this.stepBackIfLastRow(this.membersPaging, this.members().data);
              this.reloadMembers();
              this.reloadTeam();
            }
          },
          error: (err: unknown) => {
            finish();
            this.fail(err);
          },
        });
        break;
      case 'unassign':
        this.teamsService.unassignRunner(this.id, p.runner.runner?.id as number).subscribe({
          next: (res) => {
            finish();
            if (res?.runner_deleted) {
              this.notification.info('Runner and its jobs were deleted because no team uses it any more.');
            } else {
              this.notification.success('Runner unassigned.');
            }
            this.stepBackIfLastRow(this.runnersPaging, this.runners().data);
            this.reloadRunners();
            this.options$.next();
          },
          error: (err: unknown) => {
            finish();
            this.fail(err);
          },
        });
        break;
    }
  }

  /** After removing the only row of a page beyond the first, show the previous page instead of an empty one. */
  private stepBackIfLastRow(paging: WritableSignal<PageRequest>, data: Page<unknown> | null): void {
    if (paging().page > 1 && data !== null && data.items.length === 1) {
      paging.update((p) => ({ ...p, page: p.page - 1 }));
    }
  }

  private pendingMember(): Member | null {
    const p = this.pending();
    return p?.kind === 'remove' ? p.member : null;
  }

  private isSelf(member: Member | null): boolean {
    return !!member && member.user_id === this.callerUserId();
  }

  /** The interceptor toasts only network/5xx/412 errors; show the rest ourselves. */
  private fail(err: unknown): void {
    if (err instanceof ApiError && SHOWN_STATUSES.has(err.status)) this.notification.error(err.message);
  }
}
