import { ChangeDetectionStrategy, Component } from '@angular/core';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-login-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div class="bg-white rounded-2xl shadow-lg w-full max-w-sm p-8 flex flex-col items-center gap-6">

        <div class="text-center">
          <h1 class="text-2xl font-bold text-gray-900 mb-1">GRM Platform</h1>
          <p class="text-sm text-gray-500">Sign in with your GitLab account to continue</p>
        </div>

        <a
          [href]="gitlabOAuthUrl"
          class="flex items-center justify-center gap-3 w-full rounded-lg bg-[#FC6D26] hover:bg-[#e8621f] text-white font-medium text-sm px-4 py-3 transition-colors"
          aria-label="Login with GitLab"
        >
          <!-- GitLab fox logo -->
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 380" width="20" height="20" fill="currentColor" aria-hidden="true">
            <path d="M282.83 170.73l-.27-.69-26.14-68.22a6.81 6.81 0 00-2.69-3.24 7 7 0 00-8 .43 7 7 0 00-2.32 3.52l-17.65 54H154.29l-17.65-54a6.86 6.86 0 00-2.32-3.53 7 7 0 00-8-.43 6.87 6.87 0 00-2.69 3.24L97.44 170l-.26.69a48.54 48.54 0 0016.1 56.1l.09.07.24.17 39.82 29.82 19.7 14.91 12 9.06a8.07 8.07 0 009.76 0l12-9.06 19.7-14.91 40.06-30 .1-.08a48.56 48.56 0 0016.08-56.04z"/>
          </svg>
          Login with GitLab
        </a>

      </div>
    </div>
  `,
})
export class LoginPageComponent {
  /**
   * The GitLab OAuth authorisation URL the user is redirected to when they
   * click "Login with GitLab". Configure this in src/environments/environment.ts
   * (and environment.prod.ts for production) by replacing the placeholder
   * client_id and redirect_uri values.
   */
  readonly gitlabOAuthUrl: string = environment.gitlabOAuthUrl;
}
