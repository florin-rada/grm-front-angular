import { Injectable, inject, signal } from '@angular/core';
import { EMPTY, Observable, expand, finalize, of, reduce, shareReplay, tap } from 'rxjs';
import { Page, TeamSummary } from '../api/api.types';
import { ApiClientService } from './api-client.service';
import { SessionStore } from './session.store';

const PER_PAGE = 100;

@Injectable({ providedIn: 'root' })
export class TeamMembershipService {
  private readonly api = inject(ApiClientService);
  private readonly session = inject(SessionStore);
  private readonly _teams = signal<TeamSummary[]>([]);
  private readonly _loaded = signal(false);
  private ownerId: number | null = null;
  private inflight: Observable<TeamSummary[]> | null = null;
  private inflightOwner: number | null = null;
  private generation = 0;

  readonly teams = this._teams.asReadonly();
  readonly loaded = this._loaded.asReadonly();

  load(): Observable<TeamSummary[]> {
    if (!this.syncUser()) return of([]);
    return this._loaded() ? of(this._teams()) : this.refresh();
  }

  refresh(): Observable<TeamSummary[]> {
    if (!this.syncUser()) return of([]);
    if (this.inflight) return this.inflight;
    const generation = this.generation;
    const userId = this.session.user()?.id ?? null;
    const request: Observable<TeamSummary[]> = this.fetchPage(1).pipe(
      expand((p) => (p.items.length > 0 && p.page * p.per_page < p.total ? this.fetchPage(p.page + 1) : EMPTY)),
      reduce((all, p) => all.concat(p.items), [] as TeamSummary[]),
      tap((teams) => {
        if (generation !== this.generation) return; // cleared or user changed meanwhile
        this._teams.set(teams);
        this.ownerId = userId;
        this._loaded.set(true);
      }),
      finalize(() => {
        if (this.inflight === request) this.inflight = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.inflight = request;
    this.inflightOwner = userId;
    return request;
  }

  clear(): void {
    this.generation++;
    this.inflight = null;
    this.inflightOwner = null;
    this.ownerId = null;
    this._teams.set([]);
    this._loaded.set(false);
  }

  /** Drops cached/in-flight data that belongs to another user. Returns false when nobody is signed in. */
  private syncUser(): boolean {
    const id = this.session.user()?.id ?? null;
    if (id === null) {
      if (this._loaded() || this.inflight || this._teams().length) this.clear();
      return false;
    }
    if ((this.ownerId !== null && this.ownerId !== id) || (this.inflight && this.inflightOwner !== id)) this.clear();
    return true;
  }

  private fetchPage(page: number): Observable<Page<TeamSummary>> {
    return this.api.getPage<TeamSummary>('/teams', { per_page: PER_PAGE, page });
  }
}
