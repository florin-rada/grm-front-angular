import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, expand, map, reduce, shareReplay } from 'rxjs';
import { ApiClientService, QueryParams } from '../../core/services/api-client.service';
import { Page, Project, RunnerView, TeamSummary } from '../../core/api/api.types';
import { FilterOption } from '../models/filter.model';

const PER_PAGE = 100;

@Injectable({ providedIn: 'root' })
export class FilterOptionsService {
  private readonly api = inject(ApiClientService);

  private teams$?: Observable<FilterOption[]>;
  private readonly runners$ = new Map<number | 'all', Observable<RunnerView[]>>();
  private tags$?: Observable<FilterOption[]>;

  teams(): Observable<FilterOption[]> {
    this.teams$ ??= this.allPages<TeamSummary>('/teams').pipe(
      map((items) =>
        items
          .filter((t) => t.team?.id !== undefined)
          .map((t) => ({ value: t.team!.id as number, label: t.team!.name ?? `Team #${t.team!.id}` })),
      ),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.teams$;
  }

  runners(teamId?: number): Observable<FilterOption[]> {
    return this.runnerList(teamId).pipe(
      map((list) =>
        list
          .filter((r) => r.id !== undefined)
          .map((r) => ({
            value: r.id as number,
            label: r.description || `Runner #${r.gitlab_runner_id}`,
          })),
      ),
    );
  }

  tags(): Observable<FilterOption[]> {
    this.tags$ ??= this.runnerList().pipe(
      map((list) => {
        const set = new Set<string>();
        for (const r of list) for (const t of r.tags ?? []) set.add(t);
        return [...set].sort().map((t) => ({ value: t, label: t }));
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.tags$;
  }

  projects(q: string): Observable<FilterOption[]> {
    return this.api.getPage<Project>('/projects', { q, per_page: 25 }).pipe(
      map((p) =>
        p.items
          .filter((x) => x.id !== undefined)
          .map((x) => ({
            value: x.id as number,
            label: x.path_with_namespace ?? x.name ?? `Project #${x.id}`,
          })),
      ),
    );
  }

  invalidate(): void {
    this.teams$ = undefined;
    this.tags$ = undefined;
    this.runners$.clear();
  }

  /** Fetches every page of a list endpoint (the options must not be truncated at one page). */
  private allPages<T>(path: string, params: QueryParams = {}): Observable<T[]> {
    const fetch = (page: number): Observable<Page<T>> =>
      this.api.getPage<T>(path, { ...params, per_page: PER_PAGE, page });
    return fetch(1).pipe(
      expand((p) => (p.items.length > 0 && p.page * p.per_page < p.total ? fetch(p.page + 1) : EMPTY)),
      reduce((all, p) => all.concat(p.items), [] as T[]),
    );
  }

  private runnerList(teamId?: number): Observable<RunnerView[]> {
    const key = teamId ?? 'all';
    let obs = this.runners$.get(key);
    if (!obs) {
      obs = this.allPages<RunnerView>('/runners', { team_id: teamId }).pipe(
        shareReplay({ bufferSize: 1, refCount: false }),
      );
      this.runners$.set(key, obs);
    }
    return obs;
  }
}
