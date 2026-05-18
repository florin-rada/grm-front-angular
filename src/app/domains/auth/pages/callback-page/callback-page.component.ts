import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { PageSpinnerComponent } from '../../../../shared/ui/loaders/page-spinner.component';
import { NgIf } from '@angular/common';

/**
 * Handles the redirect back from GitLab after the user authorises the app.
 *
 * GitLab appends `?code=<auth_code>&state=<state>` to the redirect_uri.
 * This page reads the code and hands it to AuthService.handleOAuthCallback(),
 * which (in production) will POST it to the backend to exchange for a session.
 */
@Component({
  selector: 'app-callback-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageSpinnerComponent, NgIf],
  template: `
    <div class="min-h-screen flex flex-col items-center justify-center bg-gray-50 gap-4">
      <ng-container *ngIf="!errorMessage; else errorTpl">
        <app-page-spinner></app-page-spinner>
        <p class="text-sm text-gray-500">Completing sign-in…</p>
      </ng-container>

      <ng-template #errorTpl>
        <div
          class="rounded-lg bg-red-50 border border-red-200 px-6 py-4 text-sm text-red-700 max-w-sm text-center"
          role="alert"
        >
          <p class="font-medium mb-1">Sign-in failed</p>
          <p>{{ errorMessage }}</p>
          <a href="/auth/login" class="mt-3 inline-block underline text-red-600">
            Back to login
          </a>
        </div>
      </ng-template>
    </div>
  `,
})
export class CallbackPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  errorMessage: string | null = null;

  ngOnInit(): void {
    const code = this.route.snapshot.queryParamMap.get('code');
    const error = this.route.snapshot.queryParamMap.get('error');

    if (error) {
      this.errorMessage = `GitLab returned an error: ${error}`;
      return;
    }

    if (!code) {
      this.errorMessage = 'No authorisation code was received from GitLab.';
      return;
    }

    this.authService.handleOAuthCallback(code).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e: Error) => {
        this.errorMessage = e.message || 'Authentication failed. Please try again.';
      },
    });
  }
}
