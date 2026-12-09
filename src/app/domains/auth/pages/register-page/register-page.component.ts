import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiError, errorMessage } from '../../../../core/api/api-error';
import { AuthService } from '../../../../core/services/auth.service';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { InlineErrorComponent } from '../../../../shared/ui/states/inline-error.component';
import { strongPasswordValidator } from '../../utils/password.validator';

@Component({
  selector: 'app-register-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ButtonComponent, InlineErrorComponent],
  templateUrl: './register-page.component.html',
})
export class RegisterPageComponent {
  readonly form = new FormGroup({
    first_name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    last_name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, strongPasswordValidator],
    }),
  });
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  get passwordWeak(): boolean {
    const c = this.form.controls.password;
    return c.value !== '' && c.hasError('passwordStrength');
  }

  submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    this.auth.register(this.form.getRawValue()).subscribe({
      next: () => {
        this.submitting.set(false);
        void this.router.navigate(['/auth/login'], { queryParams: { registered: 1 } });
      },
      error: (e: unknown) => {
        this.submitting.set(false);
        this.error.set(
          e instanceof ApiError && e.status === 404
            ? 'Registration is not enabled on this server.'
            : errorMessage(e, 'Registration failed.'),
        );
      },
    });
  }
}
