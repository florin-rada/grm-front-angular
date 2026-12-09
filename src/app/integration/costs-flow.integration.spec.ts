import { HttpTestingController, TestRequest } from '@angular/common/http/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { ME, configure, list, one, pathOf, serve, team, tick } from './integration-harness';

const COST_ENDPOINTS = [
  '/reports/cost',
  '/reports/cost/trends',
  '/reports/cost/top_jobs',
  '/reports/cost/top_runners',
  '/reports/cost/anomalies',
  '/dashboard/runner_utilization',
];

describe('costs flow integration', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  afterEach(() => http.verify());

  const rules = () => ({
    '/me': () => one(ME),
    '/teams': () => list([team(2)]),
    '/reports/cost/trends': () => one([]),
    '/reports/cost/top_jobs': () => one({}),
    '/reports/cost/top_runners': () => one({}),
    '/reports/cost/anomalies': () => one([]),
    '/reports/cost': () => one({ totals: [], groups: [], unpriced_jobs: 0 }),
    '/dashboard/runner_utilization': () => one({ runners: [] }),
  });

  const costCalls = (calls: TestRequest[]) => calls.filter((r) => COST_ENDPOINTS.includes(pathOf(r).split('?')[0]));
  const param = (r: TestRequest, name: string) => r.request.params.get(name);

  it('loads every cost endpoint once with identical from/to, and again exactly once after preset 7d', async () => {
    const c = configure();
    http = c.http;
    harness = await c.harness;
    const nav = harness.navigateByUrl('/costs');
    const initial = costCalls(await serve(http, rules(), nav));
    await nav;
    // the page debounces its queries by 300ms
    initial.push(...costCalls(await serve(http, rules())));
    await tick(350);
    initial.push(...costCalls(await serve(http, rules())));

    expect(initial.map((r) => pathOf(r).split('?')[0]).sort()).toEqual([...COST_ENDPOINTS].sort());
    const from = param(initial[0], 'from');
    const to = param(initial[0], 'to');
    expect(from).toBeTruthy();
    expect(to).toBeTruthy();
    for (const r of initial) {
      expect(param(r, 'from')).toBe(from);
      expect(param(r, 'to')).toBe(to);
    }

    harness.detectChanges();
    const preset = Array.from((harness.fixture.nativeElement as HTMLElement).querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === '7d',
    );
    expect(preset).toBeDefined();
    preset!.click();
    await tick(350);
    const again = costCalls(await serve(http, rules()));

    expect(again.map((r) => pathOf(r).split('?')[0]).sort()).toEqual([...COST_ENDPOINTS].sort());
    const newFrom = param(again[0], 'from');
    expect(newFrom).not.toBe(from);
    for (const r of again) expect(param(r, 'from')).toBe(newFrom);
    // 7 days wide
    const span = new Date(param(again[0], 'to')!).getTime() - new Date(newFrom!).getTime();
    expect(Math.round(span / 86_400_000)).toBe(7);
  });
});
