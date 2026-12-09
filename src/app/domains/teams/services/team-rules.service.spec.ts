import { describe, it, expect } from 'vitest';
import { TeamRulesService } from './team-rules.service';

describe('TeamRulesService', () => {
  const rules = new TeamRulesService();

  it('canEditTeam needs admin+ and a non-personal team', () => {
    expect(rules.canEditTeam({ is_personal: true }, 'owner')).toBe(false);
    expect(rules.canEditTeam({ is_personal: false }, 'admin')).toBe(true);
    expect(rules.canEditTeam({ is_personal: false }, 'member')).toBe(false);
    expect(rules.canEditTeam({ is_personal: false }, null)).toBe(false);
  });

  it('canDeleteTeam needs the owner and a non-personal team', () => {
    expect(rules.canDeleteTeam({ is_personal: false }, 'admin')).toBe(false);
    expect(rules.canDeleteTeam({ is_personal: false }, 'owner')).toBe(true);
    expect(rules.canDeleteTeam({ is_personal: true }, 'owner')).toBe(false);
  });

  it('canAddMembers needs admin+ and a non-personal team', () => {
    expect(rules.canAddMembers({ is_personal: false }, 'admin')).toBe(true);
    expect(rules.canAddMembers({ is_personal: true }, 'owner')).toBe(false);
    expect(rules.canAddMembers({ is_personal: false }, 'member')).toBe(false);
  });

  it('assignableRoles follows the openapi role rules', () => {
    expect(rules.assignableRoles('owner', { role: 'member' })).toEqual(['member', 'admin', 'owner']);
    expect(rules.assignableRoles('owner', { role: 'admin' })).toEqual(['member', 'admin', 'owner']);
    expect(rules.assignableRoles('owner', { role: 'owner' })).toEqual([]);
    expect(rules.assignableRoles('admin', { role: 'member' })).toEqual(['member', 'admin']);
    expect(rules.assignableRoles('admin', { role: 'admin' })).toEqual([]);
    expect(rules.assignableRoles('member', { role: 'member' })).toEqual([]);
  });

  it('canRemoveMember', () => {
    expect(rules.canRemoveMember('admin', 5, { user_id: 6, role: 'member' })).toBe(true);
    expect(rules.canRemoveMember('admin', 5, { user_id: 6, role: 'admin' })).toBe(false);
    expect(rules.canRemoveMember('owner', 5, { user_id: 6, role: 'admin' })).toBe(true);
    expect(rules.canRemoveMember('owner', 5, { user_id: 6, role: 'owner' })).toBe(false);
    expect(rules.canRemoveMember('member', 5, { user_id: 6, role: 'member' })).toBe(false);
    expect(rules.canRemoveMember('member', 5, { user_id: 5, role: 'member' })).toBe(true);
    expect(rules.canRemoveMember('owner', 5, { user_id: 5, role: 'owner' })).toBe(false);
  });

  it('canLeave is false for the owner', () => {
    expect(rules.canLeave('owner')).toBe(false);
    expect(rules.canLeave('admin')).toBe(true);
    expect(rules.canLeave('member')).toBe(true);
  });
});
