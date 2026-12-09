import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import {
  AddMemberInput,
  Assignment,
  Member,
  Page,
  PageRequest,
  TeamInput,
  TeamRole,
  TeamRunner,
  TeamSummary,
  TeamWithRole,
} from '../../../core/api/api.types';
import { ApiClientService } from '../../../core/services/api-client.service';
import { TeamMembershipService } from '../../../core/services/team-membership.service';
import { FilterOptionsService } from '../../../shared/services/filter-options.service';

@Injectable({ providedIn: 'root' })
export class TeamsService {
  private readonly api = inject(ApiClientService);
  private readonly membership = inject(TeamMembershipService);
  private readonly filterOptions = inject(FilterOptionsService);

  list(p: PageRequest): Observable<Page<TeamSummary>> {
    return this.api.getPage<TeamSummary>('/teams', { page: p.page, per_page: p.per_page });
  }

  get(id: number): Observable<TeamWithRole> {
    return this.api.get<TeamWithRole>(`/teams/${id}`);
  }

  create(input: TeamInput): Observable<TeamSummary> {
    return this.api.post<TeamSummary>('/teams', input).pipe(this.afterChange({ teams: true }));
  }

  update(id: number, input: TeamInput): Observable<TeamWithRole> {
    return this.api.put<TeamWithRole>(`/teams/${id}`, input).pipe(this.afterChange({ teams: true }));
  }

  remove(id: number): Observable<void> {
    return this.api.delete(`/teams/${id}`).pipe(this.afterChange({ teams: true, runners: true }));
  }

  listMembers(teamId: number, p: PageRequest): Observable<Page<Member>> {
    return this.api.getPage<Member>(`/teams/${teamId}/members`, { page: p.page, per_page: p.per_page });
  }

  addMember(teamId: number, input: AddMemberInput): Observable<Member> {
    return this.api.post<Member>(`/teams/${teamId}/members`, input).pipe(this.afterChange({ teams: true }));
  }

  changeRole(teamId: number, userId: number, role: TeamRole): Observable<void> {
    return this.api.put<void>(`/teams/${teamId}/members/${userId}`, { role }).pipe(this.afterChange({ teams: true }));
  }

  removeMember(teamId: number, userId: number): Observable<void> {
    return this.api.delete(`/teams/${teamId}/members/${userId}`).pipe(this.afterChange({ teams: true }));
  }

  listRunners(teamId: number, p: PageRequest): Observable<Page<TeamRunner>> {
    return this.api.getPage<TeamRunner>(`/teams/${teamId}/runners`, { page: p.page, per_page: p.per_page });
  }

  assignRunner(teamId: number, runnerId: number, isShared: boolean): Observable<Assignment> {
    return this.api
      .post<Assignment>(`/teams/${teamId}/runners/${runnerId}`, { is_shared: isShared })
      .pipe(this.afterChange({ teams: true, runners: true }));
  }

  setSharing(teamId: number, runnerId: number, isShared: boolean): Observable<Assignment> {
    return this.api
      .put<Assignment>(`/teams/${teamId}/runners/${runnerId}`, { is_shared: isShared })
      .pipe(this.afterChange({ runners: true }));
  }

  unassignRunner(teamId: number, runnerId: number): Observable<{ runner_deleted: boolean }> {
    return this.api
      .delete<{ runner_deleted: boolean }>(`/teams/${teamId}/runners/${runnerId}`)
      .pipe(this.afterChange({ teams: true, runners: true }));
  }

  /** Runs side effects after a successful mutation; a failed membership refresh never fails the mutation. */
  private afterChange<T>(what: { teams?: boolean; runners?: boolean }) {
    return (source: Observable<T>): Observable<T> =>
      source.pipe(
        switchMap((result) => {
          if (what.runners) this.filterOptions.invalidate();
          if (!what.teams) return of(result);
          return this.membership.refresh().pipe(
            catchError(() => of([] as TeamSummary[])),
            map(() => result),
          );
        }),
      );
  }
}
