import { Injectable, computed, signal } from '@angular/core';
import { GitlabStatus, MeResponse, User } from '../api/api.types';

@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly _user = signal<User | null>(null);
  private readonly _gitlab = signal<GitlabStatus | null>(null);
  private readonly _checked = signal(false);

  readonly user = this._user.asReadonly();
  readonly gitlab = this._gitlab.asReadonly();
  readonly checked = this._checked.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);

  set(me: MeResponse): void {
    this._user.set(me.user);
    this._gitlab.set(me.gitlab);
    this._checked.set(true);
  }

  clear(): void {
    this._user.set(null);
    this._gitlab.set(null);
  }

  markChecked(): void {
    this._checked.set(true);
  }
}
