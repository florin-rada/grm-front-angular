import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface AppNotification {
  id: string;
  type: 'success' | 'error' | 'warn' | 'info';
  message: string;
  duration: number;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly _notifications$ = new Subject<AppNotification>();
  readonly notifications$ = this._notifications$.asObservable();

  private emit(
    type: AppNotification['type'],
    message: string,
    duration = 4000,
  ): void {
    this._notifications$.next({
      id: crypto.randomUUID(),
      type,
      message,
      duration,
    });
  }

  success(message: string, duration?: number): void {
    this.emit('success', message, duration);
  }

  error(message: string, duration?: number): void {
    this.emit('error', message, duration);
  }

  warn(message: string, duration?: number): void {
    this.emit('warn', message, duration);
  }

  info(message: string, duration?: number): void {
    this.emit('info', message, duration);
  }
}
