import { Injectable } from '@angular/core';
import { BehaviorSubject, delay, map, Observable, of, tap } from 'rxjs';
import { User } from '../models/user.model';
import { TokenService } from './token.service';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _currentUser$ = new BehaviorSubject<User | null>(null);
  readonly currentUser$ = this._currentUser$.asObservable();

  constructor(private readonly tokenService: TokenService) {
    if (!environment.authEnabled) {
      // Auth is disabled for local testing — use a stub user so the UI
      // (topbar username, role checks, etc.) behaves normally.
      this._currentUser$.next(STUB_DEV_USER);
    } else if (tokenService.hasSession()) {
      this._currentUser$.next(STUB_RESTORED_USER);
    }
  }

  /**
   * Exchange the OAuth authorisation code for a session.
   *
   * STUB: In production this would POST the code to `/api/auth/callback`.
   * The backend validates it with GitLab, then sets an HttpOnly session
   * cookie. The frontend only sets the lightweight session hint cookie here.
   */
  handleOAuthCallback(_code: string): Observable<void> {
    const mockUser: User = {
      id: '1',
      username: 'gitlab-user',
      email: 'gitlab-user@example.com',
      roles: ['admin', 'viewer'],
      teams: ['team-a', 'team-b'],
    };

    return of(mockUser).pipe(
      delay(400),
      tap((user) => {
        this.tokenService.setSession();
        this._currentUser$.next(user);
      }),
      map(() => void 0),
    );
  }

  /**
   * Sign the user out.
   *
   * STUB: In production this would POST to `/api/auth/logout` so the backend
   * can invalidate the HttpOnly session cookie server-side.
   */
  logout(): void {
    this.tokenService.clearSession();
    this._currentUser$.next(null);
  }

  isAuthenticated(): boolean {
    return this.tokenService.hasSession();
  }

  hasRole(role: string): boolean {
    return this._currentUser$.value?.roles.includes(role) ?? false;
  }
}

const STUB_RESTORED_USER: User = {
  id: '1',
  username: 'restored-user',
  email: '',
  roles: ['viewer'],
  teams: ['team-a'],
};

const STUB_DEV_USER: User = {
  id: 'dev',
  username: 'dev-user',
  email: 'dev@localhost',
  roles: ['admin', 'viewer'],
  teams: ['team-a', 'team-b'],
};
