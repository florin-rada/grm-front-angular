import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { RouterOutlet } from '@angular/router';
import { describe, it, expect, vi } from 'vitest';
import { of } from 'rxjs';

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
    isAuthenticated: vi.fn().mockReturnValue(isAuthenticated),
    currentUser$: of(null),
    logout: vi.fn(),
  };
}

describe('App Routes', () => {
  async function setup(isAuthenticated: boolean): Promise<{ router: Router; harness: RouterTestingHarness }> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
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

    it('navigating to /nonexistent redirects to /dashboard', async () => {
      const { harness, router } = await setup(true);
      await harness.navigateByUrl('/nonexistent');
      expect(router.url).toBe('/dashboard');
    });
  });

  describe('when user is NOT authenticated', () => {
    it('navigating to /auth/login resolves without redirect', async () => {
      const { harness, router } = await setup(false);
      await harness.navigateByUrl('/auth/login');
      expect(router.url).toBe('/auth/login');
    });

    it('navigating to /dashboard redirects to /auth/login', async () => {
      const { harness, router } = await setup(false);
      await harness.navigateByUrl('/dashboard');
      expect(router.url).toBe('/auth/login');
    });
  });
});
