import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { describe, it, expect } from 'vitest';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';
import { guestGuard } from './guest.guard';

function run(guard: typeof authGuard, ok: boolean | 'error', url = '/costs') {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: AuthService, useValue: { ensureSession: () => (ok === 'error' ? throwError(() => ({ status: 500 })) : of(ok)) } }],
  });
  return TestBed.runInInjectionContext(() =>
    guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
  ) as Observable<boolean | UrlTree>;
}

describe('guards', () => {
  it('authGuard allows an authenticated user', () => {
    let out: unknown;
    run(authGuard, true).subscribe((v) => (out = v));
    expect(out).toBe(true);
  });

  it('authGuard redirects to login with returnUrl', () => {
    let out: unknown;
    run(authGuard, false).subscribe((v) => (out = v));
    expect(TestBed.inject(Router).serializeUrl(out as UrlTree)).toBe('/auth/login?returnUrl=%2Fcosts');
  });

  it('guestGuard sends an authenticated user to /dashboard', () => {
    let out: unknown;
    run(guestGuard, true).subscribe((v) => (out = v));
    expect(TestBed.inject(Router).serializeUrl(out as UrlTree)).toBe('/dashboard');
  });

  it('guestGuard lets a guest through', () => {
    let out: unknown;
    run(guestGuard, false).subscribe((v) => (out = v));
    expect(out).toBe(true);
  });

  it('authGuard redirects to login when ensureSession errors (non-401)', () => {
    let out: unknown;
    run(authGuard, 'error').subscribe((v) => (out = v));
    expect(TestBed.inject(Router).serializeUrl(out as UrlTree)).toBe('/auth/login?returnUrl=%2Fcosts');
  });

  it('guestGuard lets the user through when ensureSession errors', () => {
    let out: unknown;
    run(guestGuard, 'error').subscribe((v) => (out = v));
    expect(out).toBe(true);
  });
});
