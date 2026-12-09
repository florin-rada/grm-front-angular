import { HttpTestingController, TestRequest } from '@angular/common/http/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { RunnerView } from '../core/api/api.types';
import { ME, configure, list, one, pathOf, serve, team, tick } from './integration-harness';

const runner = (id: number, extra: Partial<RunnerView> = {}): RunnerView => ({
  id,
  gitlab_runner_id: 100 + id,
  description: `runner-${id}`,
  status: 'online',
  paused: false,
  tags: ['docker'],
  teams: [{ id: 2, name: 'Team 2' }],
  ...extra,
});

describe('runners API integration', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  const seen: TestRequest[] = [];

  afterEach(() => http.verify());

  const rules = (role: 'member' | 'admin', runners: RunnerView[]) => ({
    '/me': () => one(ME),
    '/teams': () => list([team(2, role)]),
    '/runners/1/insights': () => list([]),
    '/runners/1/jobs/latest': () => one([]),
    '/runners': () => list(runners),
  });

  const open = async (role: 'member' | 'admin', runners: RunnerView[]) => {
    const c = configure();
    http = c.http;
    harness = await c.harness;
    const nav = harness.navigateByUrl('/runners');
    seen.length = 0;
    seen.push(...(await serve(http, rules(role, runners), nav)));
    await nav;
    harness.detectChanges();
    return harness.fixture.nativeElement as HTMLElement;
  };

  it('GET /runners?page=1&per_page=25 and renders one row per runner', async () => {
    const el = await open('member', [runner(1), runner(2)]);
    const runnerCalls = seen.filter((r) => pathOf(r).startsWith('/runners'));
    expect(runnerCalls).toHaveLength(1);
    expect(runnerCalls[0].request.urlWithParams).toBe('/api/v1/runners?page=1&per_page=25');
    expect(el.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('row click opens the drawer and loads open insights and the latest 10 jobs', async () => {
    const el = await open('member', [runner(1), runner(2)]);
    (el.querySelector('tbody tr') as HTMLElement).click();
    const calls = await serve(http, rules('member', [runner(1), runner(2)]));
    const urls = calls.map((r) => r.request.urlWithParams);
    expect(urls).toContain('/api/v1/runners/1/insights?status=open&page=1&per_page=50');
    expect(urls).toContain('/api/v1/runners/1/jobs/latest?limit=10');
    harness.detectChanges();
    expect(el.querySelector('app-drawer')).not.toBeNull();
  });

  it('as a team admin, Pause sends PUT /runners/1 {paused:true} and shows the Paused badge from the response', async () => {
    const el = await open('admin', [runner(1), runner(2)]);
    (el.querySelector('tbody tr') as HTMLElement).click();
    await serve(http, rules('admin', [runner(1), runner(2)]));
    harness.detectChanges();

    const pause = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Pause runner'));
    expect(pause).toBeDefined();
    pause!.click();
    await tick(5);
    const put = http.expectOne((r) => r.method === 'PUT' && r.url === '/api/v1/runners/1');
    expect(put.request.body).toEqual({ paused: true });
    put.flush(one(runner(1, { paused: true })));
    await tick(5);
    harness.detectChanges();
    const firstRow = el.querySelector('tbody tr') as HTMLElement;
    expect(firstRow.textContent).toContain('Paused');
  });
});
