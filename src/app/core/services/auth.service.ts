import { Injectable, inject } from '@angular/core';
import { HttpContext } from '@angular/common/http';
import { Observable, catchError, finalize, map, of, switchMap, tap, throwError } from 'rxjs';
import { KeycloakLoginInput, KeycloakRegisterInput, MeResponse } from '../api/api.types';
import { SKIP_AUTH_REDIRECT, SKIP_ERROR_TOAST } from '../api/http-context';
import { ApiClientService } from './api-client.service';
import { SessionStore } from './session.store';
import { TeamMembershipService } from './team-membership.service';

const RETURN_URL_KEY = 'grm.returnUrl';
const DEFAULT_RETURN_URL = '/dashboard';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiClientService);
  private readonly store = inject(SessionStore);
  private readonly membership = inject(TeamMembershipService);

  ensureSession(): Observable<boolean> {
    if (this.store.isAuthenticated()) return of(true);
    if (this.store.checked()) return of(false);
    return this.establishSession();
  }

  refreshSession(): Observable<boolean> {
    const ctx = new HttpContext().set(SKIP_AUTH_REDIRECT, true).set(SKIP_ERROR_TOAST, true);
    return this.api.get<MeResponse>('/me', undefined, ctx).pipe(
      tap((me) => this.store.set(me)),
      map(() => true),
      catchError((err: { status?: number }) => {
        if (err?.status === 401) {
          this.store.clear();
          return of(false);
        }
        return throwError(() => err);
      }),
      finalize(() => this.store.markChecked()),
    );
  }

  /**
   * Reads the session and, when signed in, loads team membership: permissions derive from it,
   * so it must be known before any page renders. A membership failure never blocks sign-in.
   */
  private establishSession(): Observable<boolean> {
    return this.refreshSession().pipe(
      switchMap((ok) =>
        ok ? this.membership.load().pipe(catchError(() => of([])), map(() => true)) : of(false),
      ),
    );
  }

  loginWithGitlab(returnUrl?: string): void {
    if (returnUrl) sessionStorage.setItem(RETURN_URL_KEY, returnUrl);
    window.location.assign(this.api.url('/auth/gitlab/login'));
  }

  loginWithKeycloak(input: KeycloakLoginInput): Observable<void> {
    return this.api
      .post('/auth/keycloak/login', input)
      .pipe(switchMap(() => this.establishSession()), map(() => void 0));
  }

  register(input: KeycloakRegisterInput): Observable<void> {
    return this.api.post('/auth/keycloak/register', input).pipe(map(() => void 0));
  }

  logout(): Observable<void> {
    return this.api.post('/auth/logout').pipe(
      map(() => void 0),
      finalize(() => {
        this.store.clear();
        this.membership.clear();
        this.store.markChecked();
      }),
    );
  }

  consumeReturnUrl(): string {
    const value = sessionStorage.getItem(RETURN_URL_KEY);
    sessionStorage.removeItem(RETURN_URL_KEY);
    return value && value.startsWith('/') && !value.startsWith('//') ? value : DEFAULT_RETURN_URL;
  }
}
