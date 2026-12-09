import { Injectable } from '@angular/core';
import { Member, Team, TeamRole } from '../../../core/api/api.types';

const isAdmin = (role: TeamRole | null | undefined): boolean => role === 'admin' || role === 'owner';

/** Pure role rules, mirroring the Teams section of the grm-back openapi.yaml. */
@Injectable({ providedIn: 'root' })
export class TeamRulesService {
  canEditTeam(team: Team, role: TeamRole | null): boolean {
    return !team.is_personal && isAdmin(role);
  }

  canDeleteTeam(team: Team, role: TeamRole | null): boolean {
    return !team.is_personal && role === 'owner';
  }

  canAddMembers(team: Team, role: TeamRole | null): boolean {
    return !team.is_personal && isAdmin(role);
  }

  assignableRoles(callerRole: TeamRole, target: Member): TeamRole[] {
    if (target.role === 'owner' || !isAdmin(callerRole)) return [];
    if (target.role === 'admin' && callerRole !== 'owner') return [];
    return callerRole === 'owner' ? ['member', 'admin', 'owner'] : ['member', 'admin'];
  }

  canRemoveMember(callerRole: TeamRole, callerUserId: number, target: Member): boolean {
    if (target.user_id === callerUserId) return this.canLeave(callerRole);
    if (target.role === 'owner' || !isAdmin(callerRole)) return false;
    return target.role === 'admin' ? callerRole === 'owner' : true;
  }

  canLeave(callerRole: TeamRole): boolean {
    return callerRole !== 'owner';
  }
}
