import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../../../core/api/api-error';
import { Job, RunnerUpdate, RunnerView } from '../../../../core/api/api.types';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { AsyncData } from '../../../../shared/models/loading-state.model';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import { StatusBadgeComponent } from '../../../../shared/ui/badges/status-badge.component';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { DrawerComponent } from '../../../../shared/ui/drawers/drawer.component';
import { InlineErrorComponent } from '../../../../shared/ui/states/inline-error.component';
import { InsightsFeedComponent } from '../../../insights/components/insights-feed/insights-feed.component';
import { InsightView } from '../../../insights';
import { RunnerStateService } from '../../services/runner-state.service';
import { RunnerEditFormComponent } from '../runner-edit-form/runner-edit-form.component';
import { RunnerSummaryComponent } from '../runner-summary/runner-summary.component';

@Component({
  selector: 'app-runner-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIf,
    NgFor,
    RouterLink,
    DrawerComponent,
    ButtonComponent,
    InlineErrorComponent,
    InsightsFeedComponent,
    RunnerSummaryComponent,
    RunnerEditFormComponent,
    StatusBadgeComponent,
    RelativeTimePipe,
  ],
  templateUrl: './runner-drawer.component.html',
})
export class RunnerDrawerComponent {
  private readonly state = inject(RunnerStateService);

  @Input() runner: RunnerView | null = null;
  @Input() open = false;
  @Input() canAdmin = false;
  /** When set, write actions are disabled and this hint is shown. */
  @Input() writeBlockedReason: string | null = null;
  @Input() insights: AsyncData<InsightView[]> | null = null;
  @Input() latestJobs: AsyncData<Job[]> | null = null;
  @Input() saving = false;
  @Input() error: ApiError | null = null;
  @Input() resolvingId: number | null = null;
  @Output() pauseToggle = new EventEmitter<{ id: number; paused: boolean }>();
  @Output() save = new EventEmitter<{ id: number; patch: RunnerUpdate }>();
  @Output() resolveInsight = new EventEmitter<number>();
  @Output() closed = new EventEmitter<void>();

  readonly settingsLink = APP_PATHS.settingsTab('gitlab');

  get title(): string {
    return this.runner ? this.state.displayName(this.runner) : 'Runner details';
  }

  get detailsLink(): string | null {
    return this.runner?.id === undefined ? null : APP_PATHS.runner(this.runner.id);
  }

  get missingCredentials(): boolean {
    return this.error?.status === 412 || this.error?.code === 'gitlab_credentials_missing';
  }

  onPause(): void {
    if (this.runner?.id === undefined) return;
    this.pauseToggle.emit({ id: this.runner.id, paused: !this.runner.paused });
  }

  onSave(patch: RunnerUpdate): void {
    if (this.runner?.id === undefined) return;
    this.save.emit({ id: this.runner.id, patch });
  }
}
