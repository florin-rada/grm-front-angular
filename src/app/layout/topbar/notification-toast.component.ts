import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Params, RouterLink } from '@angular/router';
import {
  AppNotification,
  NotificationService,
} from '../../core/services/notification.service';

@Component({
  selector: 'app-notification-toast',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, RouterLink],
  templateUrl: './notification-toast.component.html',
})
export class NotificationToastComponent {
  private readonly notificationService = inject(NotificationService);

  readonly toasts = signal<AppNotification[]>([]);

  readonly colorMap: Record<AppNotification['type'], string> = {
    success: 'bg-green-600 text-white',
    error: 'bg-red-600 text-white',
    warn: 'bg-yellow-500 text-white',
    info: 'bg-blue-600 text-white',
  };

  constructor() {
    this.notificationService.notifications$
      .pipe(takeUntilDestroyed())
      .subscribe((notification) => {
        this.toasts.update((list) => [...list, notification]);
        setTimeout(() => this.dismiss(notification.id), notification.duration);
      });
  }

  role(toast: AppNotification): 'alert' | 'status' {
    return toast.type === 'error' ? 'alert' : 'status';
  }

  linkPath(link: string): string {
    return link.split('?')[0];
  }

  linkParams(link: string): Params {
    const query = link.split('?')[1];
    return query ? Object.fromEntries(new URLSearchParams(query)) : {};
  }

  dismiss(id: string): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
