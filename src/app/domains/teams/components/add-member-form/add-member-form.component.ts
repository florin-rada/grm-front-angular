import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AddMemberInput } from '../../../../core/api/api.types';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { InlineErrorComponent } from '../../../../shared/ui/states/inline-error.component';

@Component({
  selector: 'app-add-member-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonComponent, InlineErrorComponent],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-3" novalidate>
      <div class="flex flex-wrap items-end gap-3">
        <div class="flex-1 min-w-48">
          <label for="member-email" class="block text-sm font-medium text-gray-700 mb-1"
            >Email</label
          >
          <input
            id="member-email"
            type="email"
            formControlName="email"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label for="member-role" class="block text-sm font-medium text-gray-700 mb-1">Role</label>
          <select
            id="member-role"
            formControlName="role"
            class="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="member">member</option>
            <option value="admin">admin</option>
          </select>
        </div>
        <app-button type="submit" [loading]="busy">Add member</app-button>
      </div>
      @if (showEmailError) {
        <p class="text-xs text-red-600">Enter a valid email address.</p>
      }
      <app-inline-error [message]="error"></app-inline-error>
    </form>
  `,
})
export class AddMemberFormComponent {
  @Input() busy = false;
  @Input() error: string | null = null;
  @Output() added = new EventEmitter<AddMemberInput>();

  readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    role: new FormControl<'member' | 'admin'>('member', { nonNullable: true }),
  });

  get showEmailError(): boolean {
    const c = this.form.controls.email;
    return c.invalid && (c.touched || c.dirty);
  }

  /** Called by the parent after a successful add. */
  reset(): void {
    this.form.reset({ email: '', role: 'member' });
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { email, role } = this.form.getRawValue();
    this.added.emit({ email: email.trim(), role });
  }
}
