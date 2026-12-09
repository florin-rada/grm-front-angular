import { ChangeDetectionStrategy, Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { errorMessage } from '../../../../core/api/api-error';
import { AuthService } from '../../../../core/services/auth.service';
import { PageSpinnerComponent } from '../../../../shared/ui/loaders/page-spinner.component';
import { loginErrorMessage } from '../../models/login-errors';

/** Landing page for `GITLAB_POST_LOGIN_REDIRECT`: reads `login_error` or establishes the session and team membership. */
@Component({
  selector: 'app-callback-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageSpinnerComponent, RouterLink],
  templateUrl: './callback-page.component.html',
})
export class CallbackPageComponent implements OnInit {
  readonly errorText = signal<string | null>(null);

  constructor(
    private readonly route: ActivatedRoute,
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    const failure = loginErrorMessage(this.route.snapshot.queryParamMap.get('login_error'));
    if (failure) {
      this.errorText.set(failure);
      return;
    }
    this.auth.completeLogin().subscribe({
      next: (ok) => {
        if (ok) void this.router.navigateByUrl(this.auth.consumeReturnUrl());
        else this.errorText.set('Sign-in failed. Please try again.');
      },
      error: (e: unknown) => this.errorText.set(errorMessage(e, 'Sign-in failed.')),
    });
  }
}
