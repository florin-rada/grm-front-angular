import { Injectable, inject } from '@angular/core';
import { RunnerView, TeamRole, TeamSummary } from '../api/api.types';
import { SessionStore } from './session.store';
import { TeamMembershipService } from './team-membership.service';

const isAdminRole = (role: TeamRole | undefined): boolean => role === 'admin' || role === 'owner';

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly membership = inject(TeamMembershipService);
  private readonly session = inject(SessionStore);

  roleIn(teamId: number): TeamRole | null {
    const entry = this.membership.teams().find((t) => t.team?.id === teamId);
    return entry?.role ?? null;
  }

  canAdminTeam(teamId: number): boolean {
    return isAdminRole(this.roleIn(teamId) ?? undefined);
  }

  isTeamOwner(teamId: number): boolean {
    return this.roleIn(teamId) === 'owner';
  }

  canAdminRunner(runner: Pick<RunnerView, 'teams'>): boolean {
    return (runner.teams ?? []).some((t) => t.id !== undefined && this.canAdminTeam(t.id));
  }

  isAdminOfAnyTeam(): boolean {
    return this.membership.teams().some((t) => isAdminRole(t.role));
  }

  isSystemAdmin(): boolean {
    return this.session.user()?.is_admin === true;
  }

  adminTeams(): TeamSummary[] {
    return this.membership.teams().filter((t) => isAdminRole(t.role));
  }
}
