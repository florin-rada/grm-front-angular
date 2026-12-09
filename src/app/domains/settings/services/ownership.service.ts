import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, expand, forkJoin, map, of, reduce, shareReplay } from 'rxjs';
import { Member, Page, PageRequest, RunnerView } from '../../../core/api/api.types';
import { RunnersService } from '../../runners/services/runners.service';
import { TeamsService } from '../../teams/services/teams.service';

const MEMBERS_PER_PAGE = 100;

@Injectable({ providedIn: 'root' })
export class OwnershipService {
  private readonly runnersService = inject(RunnersService);
  private readonly teamsService = inject(TeamsService);
  private members = new Map<number, Observable<Member[]>>();

  runners(p: PageRequest): Observable<Page<RunnerView>> {
    this.members = new Map(); // a new overview starts with fresh member lists
    return this.runnersService.list({}, p);
  }

  /** Members of every team the runner belongs to, deduped by user. */
  syncCandidates(runner: RunnerView): Observable<Member[]> {
    const ids = (runner.teams ?? []).map((t) => t.id).filter((id): id is number => id !== undefined);
    if (ids.length === 0) return of([]);
    return forkJoin(ids.map((id) => this.teamMembers(id))).pipe(
      map((lists) => {
        const seen = new Map<number, Member>();
        for (const m of lists.flat()) if (m.user_id !== undefined && !seen.has(m.user_id)) seen.set(m.user_id, m);
        return [...seen.values()];
      }),
    );
  }

  setSyncUser(runnerId: number, userId: number): Observable<void> {
    return this.runnersService.setSyncUser(runnerId, userId);
  }

  private teamMembers(teamId: number): Observable<Member[]> {
    let cached = this.members.get(teamId);
    if (!cached) {
      cached = this.fetchMembers(teamId, 1).pipe(
        expand((p) =>
          p.items.length > 0 && p.page * p.per_page < p.total ? this.fetchMembers(teamId, p.page + 1) : EMPTY,
        ),
        reduce((all, p) => all.concat(p.items), [] as Member[]),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
      this.members.set(teamId, cached);
    }
    return cached;
  }

  private fetchMembers(teamId: number, page: number): Observable<Page<Member>> {
    return this.teamsService.listMembers(teamId, { page, per_page: MEMBERS_PER_PAGE });
  }
}
