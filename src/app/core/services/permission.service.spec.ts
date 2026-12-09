import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { signal } from '@angular/core';
import { PermissionService } from './permission.service';
import { TeamMembershipService } from './team-membership.service';
import { SessionStore } from './session.store';

describe('PermissionService', () => {
  let svc: PermissionService;
  let store: SessionStore;

  beforeEach(() => {
    const teams = signal([
      { team: { id: 1 }, role: 'member' },
      { team: { id: 2 }, role: 'admin' },
      { team: { id: 3 }, role: 'owner' },
    ]);
    TestBed.configureTestingModule({ providers: [{ provide: TeamMembershipService, useValue: { teams } }] });
    svc = TestBed.inject(PermissionService);
    store = TestBed.inject(SessionStore);
  });

  it('roleIn / canAdminTeam', () => {
    expect(svc.roleIn(2)).toBe('admin');
    expect(svc.roleIn(99)).toBeNull();
    expect(svc.canAdminTeam(1)).toBe(false);
    expect(svc.canAdminTeam(2)).toBe(true);
    expect(svc.canAdminTeam(3)).toBe(true);
    expect(svc.canAdminTeam(99)).toBe(false);
  });

  it('isTeamOwner', () => {
    expect(svc.isTeamOwner(2)).toBe(false);
    expect(svc.isTeamOwner(3)).toBe(true);
  });

  it('canAdminRunner', () => {
    expect(svc.canAdminRunner({ teams: [{ id: 1, name: 'a', is_shared: false }] })).toBe(false);
    expect(svc.canAdminRunner({ teams: [{ id: 1 }, { id: 2 }] })).toBe(true);
    expect(svc.canAdminRunner({})).toBe(false);
  });

  it('isAdminOfAnyTeam / adminTeams', () => {
    expect(svc.isAdminOfAnyTeam()).toBe(true);
    expect(svc.adminTeams().map((t) => t.team?.id)).toEqual([2, 3]);
  });

  it('isSystemAdmin reflects the session user', () => {
    expect(svc.isSystemAdmin()).toBe(false);
    store.set({ user: { id: 1, email: 'a@b.c', is_admin: true }, gitlab: { has_oauth: true, has_pat: false } } as never);
    expect(svc.isSystemAdmin()).toBe(true);
  });
});
