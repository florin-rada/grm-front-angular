import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { TokenService } from './token.service';
import { AuthToken } from '../models/auth.model';

describe('TokenService', () => {
  let service: TokenService;
  let store: Record<string, string> = {};

  const localStorageMock = {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
    removeItem: vi.fn((key: string) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
  };

  beforeEach(() => {
    store = {};
    vi.stubGlobal('localStorage', localStorageMock);
    vi.clearAllMocks();
    TestBed.configureTestingModule({});
    service = TestBed.inject(TokenService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('setToken then getToken returns same object', () => {
    const token: AuthToken = { accessToken: 'abc123', expiresAt: Date.now() + 3_600_000 };
    service.setToken(token);
    expect(service.getToken()).toEqual(token);
  });

  it('isExpired returns false when expiresAt is in the future', () => {
    const token: AuthToken = { accessToken: 'abc', expiresAt: Date.now() + 3_600_000 };
    service.setToken(token);
    expect(service.isExpired()).toBe(false);
  });

  it('isExpired returns true when expiresAt is in the past', () => {
    const token: AuthToken = { accessToken: 'abc', expiresAt: Date.now() - 1000 };
    service.setToken(token);
    expect(service.isExpired()).toBe(true);
  });

  it('clearToken makes getToken return null', () => {
    const token: AuthToken = { accessToken: 'abc', expiresAt: Date.now() + 3_600_000 };
    service.setToken(token);
    service.clearToken();
    expect(service.getToken()).toBeNull();
  });
});
