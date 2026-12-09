import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { describe, it, expect } from 'vitest';
import { TeamMembershipService } from '../services/team-membership.service';
import { teamAccessGuard } from './team-access.guard';

function run(id: string, fail = false): unknown {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: TeamMembershipService, useValue: { load: () => (fail ? throwError(() => ({ status: 500 })) : of([{ team: { id: 2 }, role: 'member' }, { role: 'admin' }])) } },
    ],
  });
  let out: unknown;
  (
    TestBed.runInInjectionContext(() =>
      teamAccessGuard({ paramMap: convertToParamMap({ id }) } as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    ) as Observable<boolean | UrlTree>
  ).subscribe((v) => (out = v));
  return out instanceof UrlTree ? TestBed.inject(Router).serializeUrl(out) : out;
}

describe('teamAccessGuard', () => {
  it('allows a member', () => {
    expect(run('2')).toBe(true);
  });
  it('redirects a non-member to /teams', () => {
    expect(run('7')).toBe('/teams');
  });
  it('redirects to /teams when loading memberships fails', () => {
    expect(run('2', true)).toBe('/teams');
  });
  it('redirects on a non-numeric id', () => {
    expect(run('abc')).toBe('/teams');
  });
});
