import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, catchError, of, switchMap, throwError } from 'rxjs';
import { ApiError, errorMessage } from '../../../../core/api/api-error';
import {
  DEFAULT_PAGE,
  GitlabRunner,
  Job,
  Page,
  PageRequest,
  RegisterRunnerInput,
  RunnerUpdate,
  RunnerView,
  TeamSummary,
} from '../../../../core/api/api.types';
import { NotificationService } from '../../../../core/services/notification.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { SessionStore } from '../../../../core/services/session.store';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { FilterOption } from '../../../../shared/models/filter.model';
import { AsyncData, asyncIdle, asyncSuccess } from '../../../../shared/models/loading-state.model';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { EmptyStateComponent } from '../../../../shared/ui/states/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { toAsyncData } from '../../../../shared/utils/async-state';
import { InsightView } from '../../../insights';
import { RegisterRunnerDialogComponent } from '../../components/register-runner-dialog/register-runner-dialog.component';
import { RunnerDrawerComponent } from '../../components/runner-drawer/runner-drawer.component';
import { RunnerFiltersComponent } from '../../components/runner-filters/runner-filters.component';
import { RunnerTableComponent } from '../../components/runner-table/runner-table.component';
import { RunnerListFilter } from '../../models/runner.model';
import { RunnerInsightsService } from '../../services/runner-insights.service';
import { RunnersService } from '../../services/runners.service';

const NO_PAT_HINT = 'Add a GitLab personal access token in Settings to edit or pause runners.';

function tapError<T>(fn: (err: unknown) => void) {
  return (source: Observable<T>): Observable<T> =>
    source.pipe(
      catchError((err: unknown) => {
        fn(err);
        return throwError(() => err);
      }),
    );
}

function toApiError(err: unknown): ApiError {
  return err instanceof ApiError ? err : new ApiError(0, 'unknown', errorMessage(err));
}

@Component({
  selector: 'app-runners-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageContainerComponent,
    ButtonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    RunnerFiltersComponent,
    RunnerTableComponent,
    RunnerDrawerComponent,
    RegisterRunnerDialogComponent,
  ],
  templateUrl: './runners-page.component.html',
})
export class RunnersPageComponent {
  private readonly runnersService = inject(RunnersService);
  private readonly insightsService = inject(RunnerInsightsService);
  private readonly notification = inject(NotificationService);
  private readonly permission = inject(PermissionService);
  private readonly session = inject(SessionStore);
  private readonly filterOptions = inject(FilterOptionsService);

  private readonly reload$ = new Subject<void>();
  private readonly drawerLoad$ = new Subject<number>();
  private readonly insightsLoad$ = new Subject<number>();
  private readonly candidatesLoad$ = new Subject<void>();

  readonly filter = signal<RunnerListFilter>({});
  readonly paging = signal<PageRequest>({ ...DEFAULT_PAGE });
  readonly data = signal<AsyncData<Page<RunnerView>>>(asyncIdle());
  readonly teamOptions = signal<FilterOption[]>([]);

  readonly selected = signal<RunnerView | null>(null);
  readonly insights = signal<AsyncData<InsightView[]> | null>(null);
  readonly latestJobs = signal<AsyncData<Job[]> | null>(null);
  readonly saving = signal(false);
  readonly editError = signal<ApiError | null>(null);
  readonly resolvingId = signal<number | null>(null);

  readonly registerOpen = signal(false);
  readonly candidates = signal<AsyncData<GitlabRunner[]> | null>(null);
  readonly registering = signal(false);
  readonly registerError = signal<ApiError | null>(null);
  readonly adminTeams = signal<TeamSummary[]>([]);

  readonly canAdmin = computed(() => {
    const r = this.selected();
    return r !== null && this.permission.canAdminRunner(r);
  });
  readonly writeBlockedReason = computed(() => (this.session.gitlab()?.has_pat ? null : NO_PAT_HINT));
  readonly isEmpty = computed(() => this.data().state === 'success' && (this.data().data?.items.length ?? 0) === 0);
  readonly hasFilter = computed(() => Object.keys(this.filter()).length > 0);

  constructor() {
    this.reload$
      .pipe(
        switchMap(() => toAsyncData(this.runnersService.list(this.filter(), this.paging()))),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.data.set(d));

    this.drawerLoad$
      .pipe(
        switchMap((id) => toAsyncData(this.runnersService.latestJobs(id))),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.latestJobs.set(d));

    this.insightsLoad$
      .pipe(
        switchMap((id) => toAsyncData(this.insightsService.open(id))),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.insights.set(d));

    this.candidatesLoad$
      .pipe(
        switchMap(() => {
          this.registerError.set(null);
          return toAsyncData(
            this.runnersService.listFromGitlab().pipe(
              tapError((err) => this.registerError.set(toApiError(err))),
            ),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.candidates.set(d));

    this.filterOptions
      .teams()
      .pipe(
        catchError(() => of([] as FilterOption[])),
        takeUntilDestroyed(),
      )
      .subscribe((t) => this.teamOptions.set(t));

    this.load();
  }

  load(): void {
    this.reload$.next();
  }

  onFilterChange(f: RunnerListFilter): void {
    this.filter.set(f);
    this.paging.update((p) => ({ ...p, page: 1 }));
    this.load();
  }

  onPageChange(page: number): void {
    this.paging.update((p) => ({ ...p, page }));
    this.load();
  }

  onPageSizeChange(perPage: number): void {
    this.paging.set({ page: 1, per_page: perPage });
    this.load();
  }

  select(runner: RunnerView): void {
    this.selected.set(runner);
    this.editError.set(null);
    this.insights.set(null);
    this.latestJobs.set(null);
    if (runner.id === undefined) return;
    this.drawerLoad$.next(runner.id);
    this.insightsLoad$.next(runner.id);
  }

  close(): void {
    this.selected.set(null);
    this.editError.set(null);
  }

  onPauseToggle(e: { id: number; paused: boolean }): void {
    const request = e.paused ? this.runnersService.pause(e.id) : this.runnersService.resume(e.id);
    this.write(request, e.paused ? 'Runner paused.' : 'Runner resumed.');
  }

  onSave(e: { id: number; patch: RunnerUpdate }): void {
    this.write(this.runnersService.update(e.id, e.patch), 'Runner updated.');
  }

  onResolveInsight(id: number): void {
    this.resolvingId.set(id);
    this.insightsService.resolve(id).subscribe({
      next: () => {
        this.resolvingId.set(null);
        this.notification.success('Insight resolved.');
        this.reloadInsights();
      },
      error: (err: unknown) => {
        this.resolvingId.set(null);
        if (err instanceof ApiError && err.status === 409) {
          this.notification.info('Already resolved.');
          this.reloadInsights();
        } else if (err instanceof ApiError && [403, 404, 422].includes(err.status)) {
          this.notification.error(err.message);
        }
      },
    });
  }

  openRegister(): void {
    this.registerError.set(null);
    this.adminTeams.set(this.permission.adminTeams());
    this.registerOpen.set(true);
    this.loadCandidates();
  }

  closeRegister(): void {
    if (!this.registering()) this.registerOpen.set(false);
  }

  loadCandidates(): void {
    this.candidatesLoad$.next();
  }

  onRegister(input: RegisterRunnerInput): void {
    this.registering.set(true);
    this.registerError.set(null);
    this.runnersService.register(input).subscribe({
      next: () => {
        this.registering.set(false);
        this.registerOpen.set(false);
        this.notification.success('Runner added.');
        this.load();
      },
      error: (err: unknown) => {
        this.registering.set(false);
        this.registerError.set(toApiError(err));
      },
    });
  }

  private reloadInsights(): void {
    const id = this.selected()?.id;
    if (id !== undefined) this.insightsLoad$.next(id);
  }

  /** Applies a runner write; the UI only changes from the server's response. */
  private write(request: ReturnType<RunnersService['update']>, success: string): void {
    this.saving.set(true);
    this.editError.set(null);
    request.subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.applyUpdated(updated);
        this.notification.success(success);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.editError.set(toApiError(err));
      },
    });
  }

  private applyUpdated(updated: RunnerView): void {
    if (this.selected()?.id === updated.id) this.selected.set(updated);
    const current = this.data();
    if (current.data) {
      const items = current.data.items.map((r) => (r.id === updated.id ? updated : r));
      this.data.set(asyncSuccess({ ...current.data, items }));
    }
  }
}
