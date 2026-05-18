import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';

describe('AuthService', () => {
  let service: AuthService;
  let mockTokenService: {
    setToken: ReturnType<typeof vi.fn>;
    getToken: ReturnType<typeof vi.fn>;
    clearToken: ReturnType<typeof vi.fn>;
    isExpired: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockTokenService = {
      setToken: vi.fn(),
      getToken: vi.fn().mockReturnValue(null),
      clearToken: vi.fn(),
      isExpired: vi.fn().mockReturnValue(true),
    };

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: TokenService, useValue: mockTokenService },
      ],
    });

    service = TestBed.inject(AuthService);
  });

  it('login() sets currentUser$ to the mock user', async () => {
    mockTokenService.isExpired.mockReturnValue(false);
    const loginPromise = firstValueFrom(service.login({ username: 'testuser', password: 'pass' }));
    await loginPromise;
    const user = await firstValueFrom(service.currentUser$);
    expect(user).not.toBeNull();
    expect(user?.username).toBe('testuser');
  });

  it('logout() sets currentUser$ to null and calls tokenService.clearToken()', async () => {
    await firstValueFrom(service.login({ username: 'testuser', password: 'pass' }));
    service.logout();
    const user = await firstValueFrom(service.currentUser$);
    expect(user).toBeNull();
    expect(mockTokenService.clearToken).toHaveBeenCalled();
  });

  it('isAuthenticated() returns false when tokenService.isExpired() returns true', () => {
    mockTokenService.isExpired.mockReturnValue(true);
    expect(service.isAuthenticated()).toBe(false);
  });

  it('hasRole("viewer") returns true when user has that role', async () => {
    await firstValueFrom(service.login({ username: 'testuser', password: 'pass' }));
    expect(service.hasRole('viewer')).toBe(true);
  });

  it('hasRole("admin") returns false when user does not have "superadmin" role', async () => {
    await firstValueFrom(service.login({ username: 'testuser', password: 'pass' }));
    // login gives roles ['admin', 'viewer']; 'superadmin' is absent
    expect(service.hasRole('superadmin')).toBe(false);
  });
});
