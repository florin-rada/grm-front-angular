import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { APP_PATHS } from '../../core/config/app-paths';
import { AuthService } from '../../core/services/auth.service';
import { SessionStore } from '../../core/services/session.store';
import { ButtonComponent } from '../../shared/ui/buttons/button.component';

type GitlabState = 'none' | 'read-only' | 'connected';

@Component({
  selector: 'app-topbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent],
  templateUrl: './topbar.component.html',
})
export class TopbarComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly session = inject(SessionStore);

  readonly gitlabSettingsLink = APP_PATHS.settings;
  readonly gitlabSettingsParams = { tab: 'gitlab' };
  readonly readOnlyHint = 'Add a personal access token with the api scope to edit runners';

  readonly user = this.session.user;
  readonly displayName = computed(() => {
    const u = this.session.user();
    return u ? u.full_name || u.username || u.email || '' : '';
  });
  readonly gitlabState = computed<GitlabState | null>(() => {
    const g = this.session.gitlab();
    if (!g) return null;
    if (g.has_pat) return 'connected';
    if (g.has_oauth) return 'read-only';
    return 'none';
  });

  logout(): void {
    const go = () => void this.router.navigateByUrl(APP_PATHS.login);
    this.authService.logout().subscribe({ next: go, error: go });
  }
}
