import { Injectable, Signal, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { GitlabStatus, PatInput } from '../../../core/api/api.types';
import { ApiClientService } from '../../../core/services/api-client.service';
import { AuthService } from '../../../core/services/auth.service';
import { SessionStore } from '../../../core/services/session.store';

@Injectable({ providedIn: 'root' })
export class GitlabAccessService {
  private readonly api = inject(ApiClientService);
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionStore);

  readonly status: Signal<GitlabStatus | null> = this.session.gitlab;

  /** The token is write-only: it is sent once and never kept. */
  savePat(input: PatInput): Observable<void> {
    return this.api.put<void>('/me/gitlab/pat', input).pipe(
      switchMap(() => this.auth.refreshSession()),
      map(() => void 0),
    );
  }

  removePat(): Observable<void> {
    return this.api.delete<void>('/me/gitlab/pat').pipe(
      switchMap(() => this.auth.refreshSession()),
      map(() => void 0),
    );
  }
}
