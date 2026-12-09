import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Subject, switchMap } from 'rxjs';
import { errorMessage } from '../../../../core/api/api-error';
import { DEFAULT_PAGE, Page, PageRequest, TeamInput, TeamSummary } from '../../../../core/api/api.types';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { NotificationService } from '../../../../core/services/notification.service';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { AsyncData, asyncIdle } from '../../../../shared/models/loading-state.model';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { ModalComponent } from '../../../../shared/ui/modals/modal.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { PaginationComponent } from '../../../../shared/ui/tables/pagination.component';
import { toAsyncData } from '../../../../shared/utils/async-state';
import { TeamFormComponent } from '../../components/team-form/team-form.component';
import { TeamListComponent } from '../../components/team-list/team-list.component';
import { TeamsService } from '../../services/teams.service';

@Component({
  selector: 'app-teams-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageContainerComponent,
    ErrorStateComponent,
    ButtonComponent,
    ModalComponent,
    PaginationComponent,
    TeamFormComponent,
    TeamListComponent,
  ],
  templateUrl: './teams-page.component.html',
})
export class TeamsPageComponent {
  private readonly teamsService = inject(TeamsService);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly reload$ = new Subject<void>();

  readonly paging = signal<PageRequest>({ ...DEFAULT_PAGE });
  readonly data = signal<AsyncData<Page<TeamSummary>>>(asyncIdle());
  readonly creating = signal(false);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  constructor() {
    this.reload$
      .pipe(
        switchMap(() => toAsyncData(this.teamsService.list(this.paging()))),
        takeUntilDestroyed(),
      )
      .subscribe((d) => this.data.set(d));
    this.load();
  }

  load(): void {
    this.reload$.next();
  }

  onPageChange(page: number): void {
    this.paging.update((p) => ({ ...p, page }));
    this.load();
  }

  onPageSizeChange(perPage: number): void {
    this.paging.set({ page: 1, per_page: perPage });
    this.load();
  }

  openCreate(): void {
    this.formError.set(null);
    this.creating.set(true);
  }

  closeCreate(): void {
    if (!this.saving()) this.creating.set(false);
  }

  open(teamId: number): void {
    void this.router.navigateByUrl(APP_PATHS.team(teamId));
  }

  create(input: TeamInput): void {
    this.saving.set(true);
    this.formError.set(null);
    this.teamsService.create(input).subscribe({
      next: () => {
        this.saving.set(false);
        this.creating.set(false);
        this.notification.success('Team created.');
        this.load();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.formError.set(errorMessage(err));
      },
    });
  }
}
