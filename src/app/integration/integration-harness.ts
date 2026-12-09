import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { MeResponse, TeamSummary } from '../core/api/api.types';
import { authInterceptor } from '../core/interceptors/auth.interceptor';
import { errorInterceptor } from '../core/interceptors/error.interceptor';
import { APP_CONFIG } from '../core/tokens/app-config.token';

/**
 * Integration harness: the real router, guards, interceptors, services and components.
 * Only the HTTP backend is faked (HttpTestingController).
 */
export const API = '/api/v1';

export const ME: MeResponse = {
  user: { id: 1, username: 'ann', email: 'ann@example.com', is_admin: false },
  gitlab: { has_oauth: true, has_pat: true },
};

export const meta = (total: number, page = 1, per_page = 25) => ({ page, per_page, total });
export const list = <T>(items: T[], per_page = 25) => ({ data: items, meta: meta(items.length, 1, per_page) });
export const one = <T>(data: T) => ({ data });
export const unauthorized = { error: { code: 'unauthorized', message: 'Sign in required' } };

export function team(id: number, role: TeamSummary['role'] = 'member'): TeamSummary {
  return { team: { id, name: `Team ${id}` }, role, member_count: 1, runner_count: 0 };
}

export type Reply = { status?: number; body: unknown };
export type Handler = (req: TestRequest) => Reply | undefined;

export function configure(): { http: HttpTestingController; harness: Promise<RouterTestingHarness> } {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
      provideHttpClientTesting(),
      { provide: APP_CONFIG, useValue: { apiBaseUrl: API } },
    ],
  });
  return { http: TestBed.inject(HttpTestingController), harness: RouterTestingHarness.create() };
}

export const tick = (ms = 0): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Path of a request relative to the API base, without the query string. */
export const pathOf = (req: TestRequest): string => req.request.url.replace(API, '');

/**
 * Answers every open request using `rules` (first match on path prefix wins) until `until`
 * (e.g. a navigation) has settled and the app goes quiet. Returns the answered requests; unmatched ones fail the calling test.
 */
export async function serve(
  http: HttpTestingController,
  rules: Record<string, (req: TestRequest) => unknown>,
  until?: Promise<unknown>,
  rounds = 400,
): Promise<TestRequest[]> {
  const answered: TestRequest[] = [];
  let quiet = 0;
  let finished = until === undefined;
  void until?.then(() => (finished = true), () => (finished = true));
  for (let i = 0; i < rounds; i++) {
    await tick(10);
    const open = http.match(() => true);
    if (open.length === 0) {
      if (finished && ++quiet >= 2) break;
      continue;
    }
    quiet = 0;
    for (const req of open) {
      const path = pathOf(req);
      const key = Object.keys(rules).find((k) => path === k || path.startsWith(k + '?'));
      if (key === undefined) throw new Error(`Unexpected request ${req.request.method} ${req.request.urlWithParams}`);
      const out = rules[key](req) as Reply | { data: unknown } | undefined;
      const reply = out && 'status' in (out as object) ? (out as Reply) : { body: out };
      req.flush(reply.body as object, { status: reply.status ?? 200, statusText: 'x' });
      answered.push(req);
    }
  }
  return answered;
}
