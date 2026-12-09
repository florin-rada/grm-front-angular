import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface NotificationAction {
  label: string;
  link: string;
}

export interface AppNotification {
  id: string;
  type: 'success' | 'error' | 'warn' | 'info';
  message: string;
  duration: number;
  action?: NotificationAction;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  /** Identical type+message pairs inside this window are shown once. */
  static readonly DEDUPE_MS = 3000;
  /** Toasts carrying an action stay longer so the link can be reached. */
  static readonly ACTION_DURATION_MS = 10000;

  private readonly recent = new Map<string, number>();
  private readonly _notifications$ = new Subject<AppNotification>();
  readonly notifications$ = this._notifications$.asObservable();

  private emit(
    type: AppNotification['type'],
    message: string,
    requested?: number,
    action?: NotificationAction,
  ): void {
    const duration = requested ?? (action ? NotificationService.ACTION_DURATION_MS : 4000);
    const key = `${type}\u0000${message}`;
    const now = Date.now();
    const last = this.recent.get(key);
    if (last !== undefined && now - last < NotificationService.DEDUPE_MS) return;
    this.recent.set(key, now);
    for (const [k, at] of this.recent) if (now - at >= NotificationService.DEDUPE_MS) this.recent.delete(k);
    this._notifications$.next({
      id: crypto.randomUUID(),
      type,
      message,
      duration,
      action,
    });
  }

  success(message: string, duration?: number, action?: NotificationAction): void {
    this.emit('success', message, duration, action);
  }

  error(message: string, duration?: number, action?: NotificationAction): void {
    this.emit('error', message, duration, action);
  }

  warn(message: string, duration?: number, action?: NotificationAction): void {
    this.emit('warn', message, duration, action);
  }

  info(message: string, duration?: number, action?: NotificationAction): void {
    this.emit('info', message, duration, action);
  }
}
