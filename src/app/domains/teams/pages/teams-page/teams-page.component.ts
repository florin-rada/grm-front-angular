import { NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import {
  AsyncData,
  asyncError,
  asyncIdle,
  asyncLoading,
  asyncSuccess,
} from '../../../../shared/models/loading-state.model';
import { Team } from '../../models/team.model';
import { TeamsService } from '../../services/teams.service';
import { PageContainerComponent } from '../../../../layout/page-container/page-container.component';
import { PageSpinnerComponent } from '../../../../shared/ui/loaders/page-spinner.component';
import { ErrorStateComponent } from '../../../../shared/ui/states/error-state.component';
import { KpiCardComponent } from '../../../../shared/ui/cards/kpi-card.component';

@Component({
  selector: 'app-teams-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgFor,
    NgIf,
    PageContainerComponent,
    PageSpinnerComponent,
    ErrorStateComponent,
    KpiCardComponent,
  ],
  template: `
    <app-page-container pageTitle="Teams">
      <app-page-spinner *ngIf="teamsData.state === 'loading'"></app-page-spinner>

      <app-error-state
        *ngIf="teamsData.state === 'error'"
        [message]="teamsData.error ?? 'Failed to load teams'"
        (retry)="loadTeams()"
      ></app-error-state>

      <div
        *ngIf="teamsData.state === 'success'"
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <app-kpi-card
          *ngFor="let team of teamsData.data; trackBy: trackById"
          [title]="team.name"
          [value]="team.runnerCount + ' runners'"
        ></app-kpi-card>
      </div>
    </app-page-container>
  `,
})
export class TeamsPageComponent implements OnInit {
  private readonly teamsService = inject(TeamsService);

  teamsData: AsyncData<Team[]> = asyncIdle();

  ngOnInit(): void {
    this.loadTeams();
  }

  loadTeams(): void {
    this.teamsData = asyncLoading();
    this.teamsService.getTeams().subscribe({
      next: (teams) => (this.teamsData = asyncSuccess(teams)),
      error: (e: Error) => (this.teamsData = asyncError(e.message)),
    });
  }

  trackById = (_: number, team: Team) => team.id;
}
