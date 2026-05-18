import { NgClass } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { RunnerStatusPipe } from '../../pipes/runner-status.pipe';

type StatusType =
  | 'active'
  | 'idle'
  | 'offline'
  | 'paused'
  | 'success'
  | 'failed'
  | 'running'
  | 'warning';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, RunnerStatusPipe],
  template: `
    <span
      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
      [ngClass]="badgeClass"
    >
      <span class="w-1.5 h-1.5 rounded-full" [ngClass]="dotClass"></span>
      {{ status | runnerStatus }}
    </span>
  `,
})
export class StatusBadgeComponent {
  @Input() status!: StatusType;

  get badgeClass(): string {
    const map: Partial<Record<StatusType, string>> = {
      active: 'text-green-700 bg-green-50',
      success: 'text-green-700 bg-green-50',
      running: 'text-green-700 bg-green-50',
      idle: 'text-yellow-700 bg-yellow-50',
      warning: 'text-yellow-700 bg-yellow-50',
      offline: 'text-red-700 bg-red-50',
      failed: 'text-red-700 bg-red-50',
      paused: 'text-gray-600 bg-gray-100',
    };
    return map[this.status] ?? 'text-gray-600 bg-gray-100';
  }

  get dotClass(): string {
    const map: Partial<Record<StatusType, string>> = {
      active: 'bg-green-500',
      success: 'bg-green-500',
      running: 'bg-green-500',
      idle: 'bg-yellow-500',
      warning: 'bg-yellow-500',
      offline: 'bg-red-500',
      failed: 'bg-red-500',
      paused: 'bg-gray-400',
    };
    return map[this.status] ?? 'bg-gray-400';
  }
}
