import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { scan } from 'rxjs';
import { AsyncPipe, NgClass, NgFor } from '@angular/common';
import {
  AppNotification,
  NotificationService,
} from '../../core/services/notification.service';

@Component({
  selector: 'app-notification-toast',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe, NgFor, NgClass, NgIf],
  templateUrl: './notification-toast.component.html',
})
export class NotificationToastComponent implements OnInit {
  private readonly notificationService = inject(NotificationService);

  toasts: AppNotification[] = [];

  readonly colorMap: Record<AppNotification['type'], string> = {
    success: 'bg-green-600 text-white',
    error: 'bg-red-600 text-white',
    warn: 'bg-yellow-500 text-white',
    info: 'bg-blue-600 text-white',
  };

  trackById = (_: number, t: AppNotification) => t.id;

  ngOnInit(): void {
    this.notificationService.notifications$.subscribe((notification) => {
      this.toasts = [...this.toasts, notification];
      setTimeout(() => this.dismiss(notification.id), notification.duration);
    });
  }

  dismiss(id: string): void {
    this.toasts = this.toasts.filter((t) => t.id !== id);
  }
}
