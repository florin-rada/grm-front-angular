import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { authInterceptor } from './auth.interceptor';
import { TokenService } from '../services/token.service';

describe('authInterceptor', () => {
  let httpTesting: HttpTestingController;
  let httpClient: HttpClient;
  let mockTokenService: { getToken: ReturnType<typeof vi.fn>; isExpired: ReturnType<typeof vi.fn>; setToken: ReturnType<typeof vi.fn>; clearToken: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockTokenService = {
      getToken: vi.fn(),
      isExpired: vi.fn().mockReturnValue(false),
      setToken: vi.fn(),
      clearToken: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: TokenService, useValue: mockTokenService },
      ],
    });

    httpTesting = TestBed.inject(HttpTestingController);
    httpClient = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('when TokenService returns a valid token, outgoing request has Authorization header', () => {
    mockTokenService.getToken.mockReturnValue({ accessToken: 'my-token', expiresAt: Date.now() + 3_600_000 });

    httpClient.get('/api/test').subscribe();

    const req = httpTesting.expectOne('/api/test');
    expect(req.request.headers.get('Authorization')).toBe('Bearer my-token');
    req.flush({});
  });

  it('when TokenService returns null, request has no Authorization header', () => {
    mockTokenService.getToken.mockReturnValue(null);

    httpClient.get('/api/test').subscribe();

    const req = httpTesting.expectOne('/api/test');
    expect(req.request.headers.get('Authorization')).toBeNull();
    req.flush({});
  });
});
