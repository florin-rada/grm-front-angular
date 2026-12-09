import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import { ApiClientService } from '../../core/services/api-client.service';
import { Project, RunnerView, TeamSummary } from '../../core/api/api.types';
import { FilterOption } from '../models/filter.model';

@Injectable({ providedIn: 'root' })
export class FilterOptionsService {
  private readonly api = inject(ApiClientService);

  private teams$?: Observable<FilterOption[]>;
  private readonly runners$ = new Map<number | 'all', Observable<RunnerView[]>>();
  private tags$?: Observable<FilterOption[]>;

  teams(): Observable<FilterOption[]> {
    this.teams$ ??= this.api.getPage<TeamSummary>('/teams', { per_page: 100 }).pipe(
      map((p) =>
        p.items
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

  private runnerList(teamId?: number): Observable<RunnerView[]> {
    const key = teamId ?? 'all';
    let obs = this.runners$.get(key);
    if (!obs) {
      obs = this.api
        .getPage<RunnerView>('/runners', {
          per_page: 100,
          team_id: teamId,
        })
        .pipe(
          map((p) => p.items),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
      this.runners$.set(key, obs);
    }
    return obs;
  }
}
