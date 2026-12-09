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
  private readonly _notifications$ = new Subject<AppNotification>();
  readonly notifications$ = this._notifications$.asObservable();

  private emit(
    type: AppNotification['type'],
    message: string,
    duration = 4000,
    action?: NotificationAction,
  ): void {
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
