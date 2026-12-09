import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import {
  GitlabRunner,
  Job,
  Page,
  PageRequest,
  RegisterRunnerInput,
  RunnerUpdate,
  RunnerView,
} from '../../../core/api/api.types';
import { ApiClientService } from '../../../core/services/api-client.service';
import { TeamMembershipService } from '../../../core/services/team-membership.service';
import { FilterOptionsService } from '../../../shared/services/filter-options.service';
import { RunnerListFilter } from '../models/runner.model';

@Injectable({ providedIn: 'root' })
export class RunnersService {
  private readonly api = inject(ApiClientService);
  private readonly filterOptions = inject(FilterOptionsService);
  private readonly membership = inject(TeamMembershipService);

  list(f: RunnerListFilter, p: PageRequest): Observable<Page<RunnerView>> {
    return this.api.getPage<RunnerView>('/runners', {
      team_id: f.team_id,
      tag: f.tag,
      status: f.status,
      online: f.online,
      page: p.page,
      per_page: p.per_page,
    });
  }

  get(id: number): Observable<RunnerView> {
    return this.api.get<RunnerView>(`/runners/${id}`);
  }

  update(id: number, patch: RunnerUpdate): Observable<RunnerView> {
    return this.api.put<RunnerView>(`/runners/${id}`, patch);
  }

  pause(id: number): Observable<RunnerView> {
    return this.update(id, { paused: true });
  }

  resume(id: number): Observable<RunnerView> {
    return this.update(id, { paused: false });
  }

  setSyncUser(id: number, userId: number): Observable<void> {
    return this.api.put<void>(`/runners/${id}/sync_user`, { user_id: userId });
  }

  listFromGitlab(): Observable<GitlabRunner[]> {
    return this.api.get<GitlabRunner[]>('/runners/from_gitlab');
  }

  register(input: RegisterRunnerInput): Observable<RunnerView> {
    return this.api.post<RunnerView>('/runners', input).pipe(
      switchMap((runner) => {
        this.filterOptions.invalidate();
        // A failed membership refresh never fails the registration.
        return this.membership.refresh().pipe(
          catchError(() => of([])),
          map(() => runner),
        );
      }),
    );
  }

  latestJobs(id: number, limit = 10): Observable<Job[]> {
    return this.api.get<Job[]>(`/runners/${id}/jobs/latest`, { limit });
  }
}
