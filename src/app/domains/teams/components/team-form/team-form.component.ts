import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TeamInput } from '../../../../core/api/api.types';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { InlineErrorComponent } from '../../../../shared/ui/states/inline-error.component';

@Component({
  selector: 'app-team-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonComponent, InlineErrorComponent],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4" novalidate>
      <app-inline-error [message]="error"></app-inline-error>
      <div>
        <label for="team-name" class="block text-sm font-medium text-gray-700 mb-1">Name</label>
        <input
          id="team-name"
          type="text"
          formControlName="name"
          maxlength="100"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
        @if (showNameError) {
          <p class="mt-1 text-xs text-red-600">Name is required (max 100 characters).</p>
        }
      </div>
      <div>
        <label for="team-description" class="block text-sm font-medium text-gray-700 mb-1"
          >Description</label
        >
        <textarea
          id="team-description"
          formControlName="description"
          rows="3"
          maxlength="1000"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        ></textarea>
      </div>
      <div class="flex justify-end gap-2">
        <app-button variant="secondary" [disabled]="busy" (click)="cancelled.emit()"
          >Cancel</app-button
        >
        <app-button type="submit" [loading]="busy">{{ submitLabel }}</app-button>
      </div>
    </form>
  `,
})
export class TeamFormComponent {
  @Input() set value(v: TeamInput | null) {
    this.form.reset({ name: v?.name ?? '', description: v?.description ?? '' });
  }
  @Input() busy = false;
  @Input() error: string | null = null;
  @Input() submitLabel = 'Save';
  @Output() submitted = new EventEmitter<TeamInput>();
  @Output() cancelled = new EventEmitter<void>();

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(1000)],
    }),
  });

  get showNameError(): boolean {
    const c = this.form.controls.name;
    return c.invalid && (c.touched || c.dirty);
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { name, description } = this.form.getRawValue();
    this.submitted.emit({ name: name.trim(), description });
  }
}
