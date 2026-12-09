import { ChangeDetectionStrategy, Component, DestroyRef, effect, Signal, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { computed } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subject, catchError, map, of, switchMap, tap } from 'rxjs';
import { ApiError, errorMessage } from '../../../../core/api/api-error';
import {
  AlertRule,
  CostModel,
  CostModelCreate,
  DEFAULT_PAGE,
  Member,
  Page,
  PageRequest,
  RunnerView,
} from '../../../../core/api/api.types';
import { SettingsTab } from '../../../../core/config/app-paths';
import { NotificationService } from '../../../../core/services/notification.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { TeamMembershipService } from '../../../../core/services/team-membership.service';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { AsyncData, LoadingState, asyncIdle } from '../../../../shared/models/loading-state.model';
import { FilterOption } from '../../../../shared/models/filter.model';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { ConfirmDialogComponent } from '../../../../shared/ui/modals/confirm-dialog.component';
import { ModalComponent } from '../../../../shared/ui/modals/modal.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { PaginationComponent } from '../../../../shared/ui/tables/pagination.component';
import { TabItem, TabsComponent } from '../../../../shared/ui/tabs/tabs.component';
import { toAsyncData } from '../../../../shared/utils/async-state';
import { AlertRuleFormComponent } from '../../components/alert-rule-form/alert-rule-form.component';
import { AlertRuleToggle, AlertRulesTableComponent } from '../../components/alert-rules-table/alert-rules-table.component';
import { CostModelFormComponent } from '../../components/cost-model-form/cost-model-form.component';
import { CostModelsTableComponent } from '../../components/cost-models-table/cost-models-table.component';
import { GitlabAccessFormComponent } from '../../components/gitlab-access-form/gitlab-access-form.component';
import { OwnershipSettingsComponent, SyncUserChange } from '../../components/ownership-settings/ownership-settings.component';
import { AlertRuleForm, CostModelForm, PatForm, costModelScope } from '../../models/settings.model';
import { AlertRulesService } from '../../services/alert-rules.service';
import { CostModelsService } from '../../services/cost-models.service';
import { GitlabAccessService } from '../../services/gitlab-access.service';
import { OwnershipService } from '../../services/ownership.service';
import { SettingsValidationService } from '../../services/settings-validation.service';

const TABS: TabItem[] = [
  { key: 'cost-models', label: 'Cost models' },
  { key: 'alert-rules', label: 'Alert rules' },
  { key: 'gitlab', label: 'GitLab access' },
  { key: 'ownership', label: 'Ownership' },
];
const DEFAULT_TAB: SettingsTab = 'cost-models';

type DeleteKind = 'cost-model' | 'alert-rule' | 'pat';
const CONFLICT_FALLBACK = 'A cost model for this scope already exists.';

function parseTab(v: string | null): SettingsTab {
  return TABS.some((t) => t.key === v) ? (v as SettingsTab) : DEFAULT_TAB;
}

@Component({
  selector: 'app-settings-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageContainerComponent,
    TabsComponent,
    ButtonComponent,
    ModalComponent,
    ConfirmDialogComponent,
    ErrorStateComponent,
    PaginationComponent,
    CostModelsTableComponent,
    CostModelFormComponent,
    AlertRulesTableComponent,
    AlertRuleFormComponent,
    GitlabAccessFormComponent,
    OwnershipSettingsComponent,
  ],
  templateUrl: './settings-page.component.html',
})
export class SettingsPageComponent {
  readonly tabItems = TABS;
  readonly tab: Signal<SettingsTab>;

  // --- lookups -------------------------------------------------------------
  readonly teamNames = computed(() => {
    const names: Record<number, string> = {};
    for (const t of this.membership.teams()) if (t.team?.id !== undefined) names[t.team.id] = t.team.name ?? `Team #${t.team.id}`;
    return names;
  });
  readonly allTeamOptions = computed<FilterOption[]>(() =>
    this.membership
      .teams()
      .filter((t) => t.team?.id !== undefined)
      .map((t) => ({ value: t.team!.id as number, label: t.team!.name ?? `Team #${t.team!.id}` })),
  );
  readonly adminTeamOptions = computed<FilterOption[]>(() => {
    this.membership.teams(); // re-evaluate when memberships change
    return this.permissions
      .adminTeams()
      .filter((t) => t.team?.id !== undefined)
      .map((t) => ({ value: t.team!.id as number, label: t.team!.name ?? `Team #${t.team!.id}` }));
  });
  readonly runnerNames = signal<Record<number, string>>({});
  readonly costTypes = computed(() => this.validation.allowedCostModelTypes(this.permissions.isSystemAdmin()));
  readonly canCreateCostModel = computed(() => this.permissions.isSystemAdmin() || this.adminTeamOptions().length > 0);

  // --- cost models ---------------------------------------------------------
  private readonly costReload$ = new Subject<void>();
  readonly costPaging = signal<PageRequest>({ ...DEFAULT_PAGE });
  readonly costModels = signal<AsyncData<Page<CostModel>>>(asyncIdle());
  /** `'create'`, the model being edited, or null when the dialog is closed. */
  readonly costDialog = signal<'create' | CostModel | null>(null);
  readonly costSaving = signal(false);
  readonly costError = signal<string | null>(null);
  readonly formRunners = signal<FilterOption[]>([]);

  readonly canManageCostModel = (m: CostModel): boolean =>
    m.type === 'global'
      ? this.permissions.isSystemAdmin()
      : m.team_id != null && this.permissions.canAdminTeam(m.team_id);

  // --- alert rules ---------------------------------------------------------
  private readonly alertReload$ = new Subject<void>();
  readonly alertPaging = signal<PageRequest>({ ...DEFAULT_PAGE });
  readonly alertRules = signal<AsyncData<Page<AlertRule>>>(asyncIdle());
  readonly alertSaving = signal(false);
  readonly alertError = signal<string | null>(null);

  // --- gitlab --------------------------------------------------------------
  readonly gitlabStatus: GitlabAccessService['status'];
  readonly patBusy = signal(false);
  readonly patError = signal<string | null>(null);

  // --- ownership -----------------------------------------------------------
  private readonly ownershipReload$ = new Subject<void>();
  readonly ownershipPaging = signal<PageRequest>({ ...DEFAULT_PAGE });
  readonly ownershipData = signal<AsyncData<Page<RunnerView>>>(asyncIdle());
  readonly candidates = signal<Record<number, Member[]>>({});
  readonly canEditRunner = (r: RunnerView): boolean => this.permissions.canAdminRunner(r);

  // --- delete confirmation -------------------------------------------------
  readonly pendingDelete = signal<{ kind: DeleteKind; id: number | null } | null>(null);
  readonly deleting = signal(false);

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly destroyRef: DestroyRef,
    private readonly costService: CostModelsService,
    private readonly alertService: AlertRulesService,
    private readonly gitlabService: GitlabAccessService,
    private readonly ownershipService: OwnershipService,
    private readonly validation: SettingsValidationService,
    private readonly permissions: PermissionService,
    private readonly membership: TeamMembershipService,
    private readonly filterOptions: FilterOptionsService,
    private readonly notification: NotificationService,
  ) {
    this.tab = toSignal(this.route.queryParamMap.pipe(map((p) => parseTab(p.get('tab')))), {
      initialValue: DEFAULT_TAB,
    });
    this.gitlabStatus = this.gitlabService.status;
    this.costReload$
      .pipe(
        switchMap(() => toAsyncData(this.costService.list({}, this.costPaging()))),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.costModels.set(d));
    this.alertReload$
      .pipe(
        switchMap(() => toAsyncData(this.alertService.list(this.alertPaging()))),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.alertRules.set(d));
    this.ownershipReload$
      .pipe(
        switchMap(() =>
          toAsyncData(this.ownershipService.runners(this.ownershipPaging())).pipe(
            tap((d) => {
              if (d.data) this.loadCandidates(d.data.items);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.ownershipData.set(d));

    effect(() => {
      const tab = this.tab();
      untracked(() => this.onTabShown(tab));
    });
  }

  isLoading(state: LoadingState): boolean {
    return state === 'loading' || state === 'idle';
  }

  onTab(key: string): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { tab: key } });
  }

  private onTabShown(tab: SettingsTab): void {
    if (tab === 'cost-models') {
      this.reloadCostModels();
      this.filterOptions
        .runners()
        .pipe(catchError(() => of([] as FilterOption[])), takeUntilDestroyed(this.destroyRef))
        .subscribe((opts) =>
          this.runnerNames.set(Object.fromEntries(opts.map((o) => [Number(o.value), o.label]))),
        );
    } else if (tab === 'alert-rules') {
      this.reloadAlertRules();
    } else if (tab === 'ownership') {
      this.reloadOwnership();
    }
  }

  // --- cost models ---------------------------------------------------------
  reloadCostModels(): void {
    this.costReload$.next();
  }

  onCostPage(page: number): void {
    this.costPaging.update((p) => ({ ...p, page }));
    this.reloadCostModels();
  }

  onCostPageSize(per_page: number): void {
    this.costPaging.set({ page: 1, per_page });
    this.reloadCostModels();
  }

  openCostCreate(): void {
    this.costError.set(null);
    this.formRunners.set([]);
    this.costDialog.set('create');
  }

  openCostEdit(m: CostModel): void {
    this.costError.set(null);
    this.costDialog.set(m);
  }

  closeCostDialog(): void {
    if (!this.costSaving()) this.costDialog.set(null);
  }

  scopeOf(m: CostModel): string {
    return costModelScope(m, this.teamNames(), this.runnerNames());
  }

  onCostTeam(teamId: number | null): void {
    this.formRunners.set([]);
    if (teamId === null) return;
    this.filterOptions
      .runners(teamId)
      .pipe(catchError(() => of([] as FilterOption[])), takeUntilDestroyed(this.destroyRef))
      .subscribe((opts) => this.formRunners.set(opts));
  }

  saveCostModel(f: CostModelForm): void {
    const dialog = this.costDialog();
    if (dialog === null) return;
    const request: Observable<unknown> =
      dialog === 'create'
        ? this.costService.create(this.toCreate(f))
        : this.costService.update(dialog.id as number, { rate: f.rate ?? '', currency: f.currency ?? '' });
    this.costSaving.set(true);
    this.costError.set(null);
    request.subscribe({
      next: () => {
        this.costSaving.set(false);
        this.costDialog.set(null);
        this.notification.success(dialog === 'create' ? 'Cost model created.' : 'Cost model updated.');
        this.reloadCostModels();
      },
      error: (err: unknown) => {
        this.costSaving.set(false);
        this.costError.set(this.costErrorMessage(err));
      },
    });
  }

  private toCreate(f: CostModelForm): CostModelCreate {
    const out: CostModelCreate = { type: f.type, rate: f.rate ?? '', currency: f.currency ?? '' };
    if (f.type !== 'global') out.team_id = f.team_id ?? null;
    if (f.type === 'per_runner') out.runner_id = f.runner_id ?? null;
    if (f.type === 'per_tag') out.tag = (f.tag ?? '').trim();
    return out;
  }

  private costErrorMessage(err: unknown): string {
    if (err instanceof ApiError && err.status === 409) {
      return err.code === 'conflict' && err.message ? err.message : CONFLICT_FALLBACK;
    }
    return errorMessage(err, 'Could not save the cost model.');
  }

  // --- alert rules ---------------------------------------------------------
  reloadAlertRules(): void {
    this.alertReload$.next();
  }

  onAlertPage(page: number): void {
    this.alertPaging.update((p) => ({ ...p, page }));
    this.reloadAlertRules();
  }

  onAlertPageSize(per_page: number): void {
    this.alertPaging.set({ page: 1, per_page });
    this.reloadAlertRules();
  }

  createAlertRule(f: AlertRuleForm): void {
    this.alertSaving.set(true);
    this.alertError.set(null);
    this.alertService
      .create({
        type: f.type,
        team_id: f.team_id,
        threshold: f.threshold === '' ? null : f.threshold,
        enabled: f.enabled,
      })
      .subscribe({
        next: () => {
          this.alertSaving.set(false);
          this.notification.success('Alert rule added.');
          this.reloadAlertRules();
        },
        error: (err: unknown) => {
          this.alertSaving.set(false);
          this.alertError.set(errorMessage(err, 'Could not add the alert rule.'));
        },
      });
  }

  toggleAlertRule(t: AlertRuleToggle): void {
    if (t.rule.id === undefined) return;
    this.alertService
      .update(t.rule.id, { enabled: t.enabled, team_id: t.rule.team_id ?? null, threshold: t.rule.threshold ?? null })
      .subscribe({
        next: () => this.reloadAlertRules(),
        error: (err: unknown) => {
          this.notification.error(errorMessage(err, 'Could not update the alert rule.'));
          this.reloadAlertRules(); // puts the checkbox back to the stored value
        },
      });
  }

  // --- gitlab --------------------------------------------------------------
  savePat(input: PatForm): void {
    this.patBusy.set(true);
    this.patError.set(null);
    this.gitlabService.savePat(input).subscribe({
      next: () => {
        this.patBusy.set(false);
        this.notification.success('GitLab token saved.');
      },
      error: (err: unknown) => {
        this.patBusy.set(false);
        this.patError.set(errorMessage(err, 'Could not save the token.'));
      },
    });
  }

  // --- ownership -----------------------------------------------------------
  reloadOwnership(): void {
    this.ownershipReload$.next();
  }

  onOwnershipPage(page: number): void {
    this.ownershipPaging.update((p) => ({ ...p, page }));
    this.reloadOwnership();
  }

  onOwnershipPageSize(per_page: number): void {
    this.ownershipPaging.set({ page: 1, per_page });
    this.reloadOwnership();
  }

  private loadCandidates(runners: RunnerView[]): void {
    this.candidates.set({});
    for (const r of runners) {
      // Read-only viewers never see the select, so they never need the member lists.
      if (r.id === undefined || !this.canEditRunner(r)) continue;
      const id = r.id;
      this.ownershipService
        .syncCandidates(r)
        .pipe(catchError(() => of([] as Member[])), takeUntilDestroyed(this.destroyRef))
        .subscribe((members) => this.candidates.update((c) => ({ ...c, [id]: members })));
    }
  }

  changeSyncUser(c: SyncUserChange): void {
    this.ownershipService.setSyncUser(c.runnerId, c.userId).subscribe({
      next: () => {
        this.notification.success('Sync user updated.');
        this.reloadOwnership();
      },
      error: (err: unknown) => {
        this.notification.error(errorMessage(err, 'Could not change the sync user.'));
        this.reloadOwnership();
      },
    });
  }

  // --- delete confirmation -------------------------------------------------
  askDelete(kind: DeleteKind, id: number | null | undefined): void {
    this.pendingDelete.set({ kind, id: id ?? null });
  }

  cancelDelete(): void {
    if (!this.deleting()) this.pendingDelete.set(null);
  }

  deleteTitle(): string {
    switch (this.pendingDelete()?.kind) {
      case 'alert-rule':
        return 'Delete alert rule';
      case 'pat':
        return 'Remove GitLab token';
      default:
        return 'Delete cost model';
    }
  }

  deleteMessage(): string {
    switch (this.pendingDelete()?.kind) {
      case 'alert-rule':
        return 'This alert rule will stop sending emails.';
      case 'pat':
        return 'Editing runners will stop working until you add a new token.';
      default:
        return 'Jobs priced by this cost model will fall back to the next applicable model, or stay unpriced.';
    }
  }

  deleteLabel(): string {
    switch (this.pendingDelete()?.kind) {
      case 'alert-rule':
        return 'Delete alert rule';
      case 'pat':
        return 'Remove';
      default:
        return 'Delete cost model';
    }
  }

  confirmDelete(): void {
    const p = this.pendingDelete();
    if (!p) return;
    let request: Observable<void>;
    let done: string;
    let reload: () => void;
    if (p.kind === 'pat') {
      request = this.gitlabService.removePat();
      done = 'GitLab token removed.';
      reload = () => undefined;
    } else if (p.kind === 'alert-rule' && p.id !== null) {
      request = this.alertService.remove(p.id);
      done = 'Alert rule deleted.';
      reload = () => this.reloadAlertRules();
    } else if (p.kind === 'cost-model' && p.id !== null) {
      request = this.costService.remove(p.id);
      done = 'Cost model deleted.';
      reload = () => this.reloadCostModels();
    } else {
      return;
    }
    this.deleting.set(true);
    request.subscribe({
      next: () => {
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.notification.success(done);
        reload();
      },
      error: (err: unknown) => {
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.notification.error(errorMessage(err, 'Could not delete.'));
      },
    });
  }
}
