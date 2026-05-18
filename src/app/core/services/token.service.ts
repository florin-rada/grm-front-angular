import { Injectable } from '@angular/core';

/**
 * Manages a lightweight, JS-readable session hint cookie (`grm_session`).
 *
 * With cookie-based auth the backend is responsible for setting the real
 * HttpOnly session cookie. This service manages a companion non-HttpOnly
 * cookie that the frontend can read to know whether a session exists,
 * without ever handling the actual credential.
 */
@Injectable({ providedIn: 'root' })
export class TokenService {
  private readonly SESSION_COOKIE = 'grm_session';

  /** Mark the session as active (called after a successful OAuth callback). */
  setSession(durationMs = 3_600_000): void {
    const expires = new Date(Date.now() + durationMs).toUTCString();
    document.cookie = `${this.SESSION_COOKIE}=1; expires=${expires}; path=/; SameSite=Lax`;
  }

  /** Returns true when the session hint cookie is present. */
  hasSession(): boolean {
    return document.cookie
      .split(';')
      .some((c) => c.trim().startsWith(`${this.SESSION_COOKIE}=`));
  }

  /** Remove the session hint cookie (called on logout). */
  clearSession(): void {
    document.cookie = `${this.SESSION_COOKIE}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/`;
  }

  /**
   * Alias kept so `AuthService.isAuthenticated()` and existing guards compile
   * without changes: "expired" means "no active session".
   */
  isExpired(): boolean {
    return !this.hasSession();
  }
}
