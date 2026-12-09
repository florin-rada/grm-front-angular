import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { GitlabStatus } from '../../../../core/api/api.types';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { PatForm } from '../../models/settings.model';

export const DEFAULT_GITLAB_URL = 'https://gitlab.com';

@Component({
  selector: 'app-gitlab-access-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonComponent],
  template: `
    <section aria-label="GitLab connection" class="mb-6 rounded-lg border border-gray-200 bg-white p-4 space-y-2">
      @if (status?.has_oauth) {
        <p class="text-sm text-gray-800">Signed in with GitLab (read-only)</p>
      }
      @if (status?.has_pat) {
        <p class="text-sm text-gray-800">Personal access token stored for {{ status?.pat_instance_url }}</p>
      }
      @if (!status?.has_oauth && !status?.has_pat) {
        <p class="text-sm text-gray-600">No GitLab token stored.</p>
      }
      @if (status?.has_pat) {
        <app-button variant="danger" size="sm" (click)="removeRequested.emit()">Remove token</app-button>
      }
    </section>

    <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4 max-w-xl" novalidate autocomplete="off">
      <div>
        <label for="pat-instance-url" class="block text-sm font-medium text-gray-700 mb-1">GitLab instance URL</label>
        <input
          id="pat-instance-url"
          type="url"
          formControlName="instance_url"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label for="pat-token" class="block text-sm font-medium text-gray-700 mb-1">Personal access token</label>
        <input
          id="pat-token"
          type="password"
          autocomplete="off"
          formControlName="token"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
        @if (error) {
          <p role="alert" class="mt-1 text-xs text-red-600">{{ error }}</p>
        } @else if (missing()) {
          <p class="mt-1 text-xs text-red-600">Required.</p>
        }
        <p class="mt-1 text-xs text-gray-500">Editing runners needs a token with the api scope.</p>
      </div>
      <app-button type="submit" [loading]="busy">Save token</app-button>
    </form>
  `,
})
export class GitlabAccessFormComponent {
  @Input() status: GitlabStatus | null = null;
  @Input() busy = false;
  @Input() error: string | null = null;
  @Output() submitted = new EventEmitter<PatForm>();
  @Output() removeRequested = new EventEmitter<void>();

  readonly missing = signal(false);

  readonly form = new FormGroup({
    instance_url: new FormControl(DEFAULT_GITLAB_URL, { nonNullable: true, validators: [Validators.required] }),
    token: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  /** The token is handed over once and the control is emptied straight away: it is never kept or shown. */
  submit(): void {
    const { instance_url, token } = this.form.getRawValue();
    this.missing.set(token.trim() === '' || instance_url.trim() === '');
    if (this.missing()) return;
    this.form.controls.token.reset('');
    this.submitted.emit({ instance_url: instance_url.trim(), token });
  }
}
