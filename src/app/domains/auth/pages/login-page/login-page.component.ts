import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiError, errorMessage } from '../../../../core/api/api-error';
import { AuthService } from '../../../../core/services/auth.service';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { InlineErrorComponent } from '../../../../shared/ui/states/inline-error.component';
import { loginErrorMessage } from '../../models/login-errors';

@Component({
  selector: 'app-login-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ButtonComponent, InlineErrorComponent],
  templateUrl: './login-page.component.html',
})
export class LoginPageComponent {
  readonly form = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly registered: boolean;

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    route: ActivatedRoute,
  ) {
    const q = route.snapshot.queryParamMap;
    this.error.set(loginErrorMessage(q.get('login_error')));
    this.registered = q.get('registered') === '1';
    this.returnUrl = q.get('returnUrl') ?? undefined;
  }

  private readonly returnUrl?: string;

  loginWithGitlab(): void {
    this.auth.loginWithGitlab(this.returnUrl);
  }

  submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    this.auth.loginWithKeycloak(this.form.getRawValue()).subscribe({
      next: () => {
        this.submitting.set(false);
        void this.router.navigateByUrl(this.auth.consumeReturnUrl());
      },
      error: (e: unknown) => {
        this.submitting.set(false);
        this.error.set(this.messageFor(e));
      },
    });
  }

  private messageFor(e: unknown): string {
    if (e instanceof ApiError) {
      if (e.status === 404) return 'Username/password sign-in is not enabled on this server.';
      if (e.status === 401) return 'Wrong username or password.';
    }
    return errorMessage(e, 'Sign-in failed.');
  }
}
