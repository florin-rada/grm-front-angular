import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
  HttpErrorResponse,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { errorInterceptor } from './error.interceptor';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

describe('errorInterceptor', () => {
  let httpTesting: HttpTestingController;
  let httpClient: HttpClient;
  let mockAuthService: { logout: ReturnType<typeof vi.fn>; isAuthenticated: ReturnType<typeof vi.fn> };
  let mockNotificationService: { error: ReturnType<typeof vi.fn> };
  let mockRouter: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockAuthService = { logout: vi.fn(), isAuthenticated: vi.fn().mockReturnValue(true) };
    mockNotificationService = { error: vi.fn() };
    mockRouter = { navigate: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: mockAuthService },
        { provide: NotificationService, useValue: mockNotificationService },
        { provide: Router, useValue: mockRouter },
      ],
    });

    httpTesting = TestBed.inject(HttpTestingController);
    httpClient = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('401 response calls authService.logout() and router.navigate(["/auth"])', () => {
    httpClient.get('/api/protected').subscribe({ error: () => {} });

    const req = httpTesting.expectOne('/api/protected');
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(mockAuthService.logout).toHaveBeenCalled();
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/auth']);
  });

  it('500 response calls notificationService.error() and re-throws', () => {
    let caughtError: HttpErrorResponse | undefined;
    httpClient.get('/api/data').subscribe({ error: (err) => { caughtError = err; } });

    const req = httpTesting.expectOne('/api/data');
    req.flush({ message: 'Internal error' }, { status: 500, statusText: 'Server Error' });

    expect(mockNotificationService.error).toHaveBeenCalled();
    expect(caughtError).toBeInstanceOf(HttpErrorResponse);
    expect(caughtError?.status).toBe(500);
  });
});
