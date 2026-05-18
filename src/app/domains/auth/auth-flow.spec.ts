import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Observable, of, throwError } from 'rxjs';
import { User } from '../../core/models/user.model';

import { LoginPageComponent } from './pages/login-page/login-page.component';
import { AuthService } from '../../core/services/auth.service';

// ---------------------------------------------------------------------------
// LoginPageComponent integration tests
// ---------------------------------------------------------------------------

describe('Auth flow — LoginPageComponent', () => {
  let fixture: ComponentFixture<LoginPageComponent>;
  let component: LoginPageComponent;
  let mockAuthService: { login: ReturnType<typeof vi.fn>; currentUser$: Observable<User | null> };
  let mockRouter: { navigate: ReturnType<typeof vi.fn> };

  function setup(loginReturn: Observable<void>): void {
    mockAuthService = {
      login: vi.fn().mockReturnValue(loginReturn),
      currentUser$: of<User | null>(null),
    };
    mockRouter = { navigate: vi.fn() };

    TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter },
      ],
    });

    fixture = TestBed.createComponent(LoginPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('submitting the form with valid credentials calls authService.login() once', () => {
    setup(of<void>(void 0));

    component.form.setValue({ username: 'admin', password: 'secret' });
    component.onSubmit();

    expect(mockAuthService.login).toHaveBeenCalledTimes(1);
    expect(mockAuthService.login).toHaveBeenCalledWith({ username: 'admin', password: 'secret' });
  });

  it('after login() resolves, router.navigate(["/dashboard"]) is called', () => {
    setup(of<void>(void 0));

    component.form.setValue({ username: 'admin', password: 'secret' });
    component.onSubmit();

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/dashboard']);
  });

  it('when login() throws, errorMessage is set and displayed in the template', () => {
    setup(throwError(() => new Error('Invalid credentials')) as Observable<void>);

    component.form.setValue({ username: 'bad', password: 'wrong' });
    component.onSubmit();
    fixture.detectChanges();

    expect(component.errorMessage).toBe('Invalid credentials');

    const alert: HTMLElement | null = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert?.textContent?.trim()).toContain('Invalid credentials');
  });

  it('submitting with empty username keeps form invalid and does not call login()', () => {
    setup(of<void>(void 0));

    // Leave username blank, only set password
    component.form.setValue({ username: '', password: 'secret' });
    component.onSubmit();

    expect(component.form.invalid).toBe(true);
    expect(mockAuthService.login).not.toHaveBeenCalled();
  });
});
