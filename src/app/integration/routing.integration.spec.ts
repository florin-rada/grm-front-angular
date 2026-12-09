import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { HttpTestingController } from '@angular/common/http/testing';
import { SessionStore } from '../core/services/session.store';
import { RunnersPageComponent } from '../domains/runners/pages/runners-page/runners-page.component';
import { TeamDetailPageComponent } from '../domains/teams/pages/team-detail-page/team-detail-page.component';
import { ME, configure, list, one, serve, team, tick, unauthorized } from './integration-harness';

describe('routing integration', () => {
  let http: HttpTestingController;
  afterEach(() => http.verify());

  const boot = async () => {
    const c = configure();
    http = c.http;
    return c.harness;
  };

  it('/costs unauthenticated: GET /me -> 401 -> /auth/login?returnUrl=%2Fcosts', async () => {
    const harness = await boot();
    const nav = harness.navigateByUrl('/costs');
    await serve(http, { '/me': () => ({ status: 401, body: unauthorized }) }, nav);
    await nav;
    expect(TestBed.inject(Router).url).toBe('/auth/login?returnUrl=%2Fcosts');
  });

  it('GitLab callback loads /me and /teams before landing on the return url', async () => {
    const harness = await boot();
    sessionStorage.setItem('grm.returnUrl', '/teams');
    const nav = harness.navigateByUrl('/auth/callback');
    const seen: string[] = [];
    await serve(http, {
      '/me': () => (seen.push('/me'), one(ME)),
      '/teams': (req) => (seen.push(`/teams per_page=${req.request.params.get('per_page')}`), list([team(2, 'admin')])),
    }, nav);
    await nav;
    await serve(http, { '/teams': () => list([team(2, 'admin')]) }, tick(50));
    expect(TestBed.inject(Router).url).toBe('/teams');
    // membership (per_page=100) is loaded by the session step, before the page's own list request
    expect(seen.slice(0, 2)).toEqual(['/me', '/teams per_page=100']);
  });

  it('/teams/7 as a member of team 2 only redirects to /teams', async () => {
    const harness = await boot();
    const nav = harness.navigateByUrl('/teams/7');
    await serve(http, {
      '/me': () => one(ME),
      '/teams': () => list([team(2)]),
    }, nav);
    await nav;
    expect(TestBed.inject(Router).url).toBe('/teams');
  });

  it('/teams/2 as a member renders the team detail page', async () => {
    const harness = await boot();
    const nav = harness.navigateByUrl('/teams/2');
    await serve(http, {
      '/me': () => one(ME),
      '/teams': () => list([team(2)]),
      '/teams/2': () => one({ team: { id: 2, name: 'Team 2' }, role: 'member' }),
      '/teams/2/members': () => list([]),
      '/teams/2/runners': () => list([]),
    }, nav);
    await nav;
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/teams/2');
    const page = harness.fixture.debugElement.query(By.directive(TeamDetailPageComponent));
    expect(page).not.toBeNull();
    expect((page.nativeElement as HTMLElement).tagName.toLowerCase()).toBe('app-team-detail-page');
  });

  it('an API 401 while on /runners clears the session and redirects to login', async () => {
    const harness = await boot();
    const nav = harness.navigateByUrl('/runners');
    await serve(http, {
      '/me': () => one(ME),
      '/runners': () => list([]),
      '/teams': () => list([]),
    }, nav);
    await nav;
    const session = TestBed.inject(SessionStore);
    expect(session.isAuthenticated()).toBe(true);
    expect(TestBed.inject(Router).url).toBe('/runners');

    // the next runners request is rejected by the server (session expired)
    harness.detectChanges();
    harness.fixture.debugElement.query(By.directive(RunnersPageComponent)).componentInstance.load();
    await serve(http, { '/runners': () => ({ status: 401, body: unauthorized }) });
    await tick(10);
    expect(session.isAuthenticated()).toBe(false);
    expect(TestBed.inject(Router).url).toBe('/auth/login?returnUrl=%2Frunners');
  });
});
