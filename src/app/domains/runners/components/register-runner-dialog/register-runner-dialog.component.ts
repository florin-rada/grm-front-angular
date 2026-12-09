import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { ApiError } from '../../../../core/api/api-error';
import { GitlabRunner, RegisterRunnerInput, TeamSummary } from '../../../../core/api/api.types';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { AsyncData } from '../../../../shared/models/loading-state.model';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { ModalComponent } from '../../../../shared/ui/modals/modal.component';
import { InlineErrorComponent } from '../../../../shared/ui/states/inline-error.component';

@Component({
  selector: 'app-register-runner-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, NgFor, ModalComponent, ButtonComponent, InlineErrorComponent],
  templateUrl: './register-runner-dialog.component.html',
})
export class RegisterRunnerDialogComponent implements OnChanges {
  @Input() open = false;
  @Input() candidates: AsyncData<GitlabRunner[]> | null = null;
  /** Teams the caller administers (the personal team is offered separately). */
  @Input() teams: TeamSummary[] = [];
  @Input() busy = false;
  @Input() error: ApiError | null = null;
  @Output() submitted = new EventEmitter<RegisterRunnerInput>();
  @Output() cancelled = new EventEmitter<void>();
  @Output() retry = new EventEmitter<void>();

  readonly settingsLink = APP_PATHS.settingsTab('gitlab');

  selectedId: number | null = null;
  teamValue = '';
  isShared = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && !this.open) this.reset();
    if (changes['candidates'] && !this.isSelectable(this.selectedId)) this.selectedId = null;
  }

  get teamOptions(): TeamSummary[] {
    return this.teams.filter((t) => t.team?.id !== undefined && !t.team.is_personal);
  }

  get missingCredentials(): boolean {
    return this.error?.status === 412 || this.error?.code === 'gitlab_credentials_missing';
  }

  isRegistered(r: GitlabRunner): boolean {
    return r.registered_runner_id !== undefined && r.registered_runner_id !== null;
  }

  label(r: GitlabRunner): string {
    return r.description?.trim() || r.name?.trim() || `Runner #${r.id}`;
  }

  select(r: GitlabRunner): void {
    if (!this.isRegistered(r) && r.id !== undefined) this.selectedId = r.id;
  }

  private reset(): void {
    this.selectedId = null;
    this.teamValue = '';
    this.isShared = false;
  }

  /** True when the id is a candidate that is not yet registered. */
  private isSelectable(id: number | null): boolean {
    if (id === null) return true;
    const c = this.candidates?.data?.find((r) => r.id === id);
    return c !== undefined && !this.isRegistered(c);
  }

  submit(): void {
    if (this.selectedId === null || this.busy || !this.isSelectable(this.selectedId)) return;
    this.submitted.emit({
      gitlab_runner_id: this.selectedId,
      team_id: this.teamValue === '' ? null : Number(this.teamValue),
      is_shared: this.isShared,
    });
  }
}
