import { Injectable, inject, signal } from '@angular/core';
import { EMPTY, Observable, expand, of, reduce, tap } from 'rxjs';
import { Page, TeamSummary } from '../api/api.types';
import { ApiClientService } from './api-client.service';

const PER_PAGE = 100;

@Injectable({ providedIn: 'root' })
export class TeamMembershipService {
  private readonly api = inject(ApiClientService);
  private readonly _teams = signal<TeamSummary[]>([]);
  private readonly _loaded = signal(false);

  readonly teams = this._teams.asReadonly();
  readonly loaded = this._loaded.asReadonly();

  load(): Observable<TeamSummary[]> {
    return this._loaded() ? of(this._teams()) : this.refresh();
  }

  refresh(): Observable<TeamSummary[]> {
    return this.fetchPage(1).pipe(
      expand((p) => (p.items.length > 0 && p.page * p.per_page < p.total ? this.fetchPage(p.page + 1) : EMPTY)),
      reduce((all, p) => all.concat(p.items), [] as TeamSummary[]),
      tap((teams) => {
        this._teams.set(teams);
        this._loaded.set(true);
      }),
    );
  }

  clear(): void {
    this._teams.set([]);
    this._loaded.set(false);
  }

  private fetchPage(page: number): Observable<Page<TeamSummary>> {
    return this.api.getPage<TeamSummary>('/teams', { per_page: PER_PAGE, page });
  }
}
