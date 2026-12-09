import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { RouterOutlet } from '@angular/router';
import { describe, it, expect, vi } from 'vitest';
import { of } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { APP_CONFIG } from './core/tokens/app-config.token';

import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';
import { ShellComponent } from './layout/shell/shell.component';

// Stub components to avoid rendering the full shell with broken child deps
@Component({ selector: 'app-sidebar', standalone: true, template: '' })
class StubSidebarComponent {}

@Component({ selector: 'app-topbar', standalone: true, template: '' })
class StubTopbarComponent {}

@Component({ selector: 'app-page-container', standalone: true, template: '<ng-content />' })
class StubPageContainerComponent {}

@Component({ selector: 'app-notification-toast', standalone: true, template: '' })
class StubNotificationToastComponent {}

function buildMockAuthService(isAuthenticated: boolean) {
  return {
    ensureSession: vi.fn().mockReturnValue(of(isAuthenticated)),
    logout: vi.fn(),
    rememberReturnUrl: vi.fn(),
  };
}

describe('App Routes', () => {
  async function setup(isAuthenticated: boolean): Promise<{ router: Router; harness: RouterTestingHarness }> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: AuthService,
          useValue: buildMockAuthService(isAuthenticated),
        },
      ],
    });

    // Replace ShellComponent's child imports so it renders without errors
    TestBed.overrideComponent(ShellComponent, {
      set: {
        imports: [RouterOutlet, StubSidebarComponent, StubTopbarComponent, StubPageContainerComponent, StubNotificationToastComponent],
      },
    });

    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    return { router, harness };
  }

  describe('when user IS authenticated', () => {
    it('navigating to "" redirects to /dashboard', async () => {
      const { harness, router } = await setup(true);
      await harness.navigateByUrl('/');
      expect(router.url).toBe('/dashboard');
    });

    it('navigating to /dashboard resolves and URL stays /dashboard', async () => {
      const { harness, router } = await setup(true);
      await harness.navigateByUrl('/dashboard');
      expect(router.url).toBe('/dashboard');
    });

    it('navigating to /auth/login redirects to /dashboard', async () => {
      const { harness, router } = await setup(true);
      await harness.navigateByUrl('/auth/login');
      expect(router.url).toBe('/dashboard');
    });

    it('navigating to /nonexistent redirects to /dashboard', async () => {
      const { harness, router } = await setup(true);
      await harness.navigateByUrl('/nonexistent');
      expect(router.url).toBe('/dashboard');
    });
  });

  describe('when user is NOT authenticated', () => {
    it('navigating to /costs redirects to login with returnUrl', async () => {
      const { harness, router } = await setup(false);
      await harness.navigateByUrl('/costs');
      expect(router.url).toBe('/auth/login?returnUrl=%2Fcosts');
    });

    it('navigating to /auth/login resolves without redirect', async () => {
      const { harness, router } = await setup(false);
      await harness.navigateByUrl('/auth/login');
      expect(router.url).toBe('/auth/login');
    });
  });
});
