import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RunnerStatusPipe } from '../../pipes/runner-status.pipe';

type Tone = 'green' | 'yellow' | 'red' | 'blue' | 'gray';

const TONES: Record<string, Tone> = {
  active: 'green',
  online: 'green',
  success: 'green',
  running: 'green',
  resolved: 'green',
  idle: 'yellow',
  warning: 'yellow',
  stale: 'yellow',
  pending: 'yellow',
  open: 'yellow',
  offline: 'red',
  failed: 'red',
  critical: 'red',
  info: 'blue',
  paused: 'gray',
  never_contacted: 'gray',
  canceled: 'gray',
};

const BADGE: Record<Tone, string> = {
  green: 'text-green-700 bg-green-50',
  yellow: 'text-yellow-700 bg-yellow-50',
  red: 'text-red-700 bg-red-50',
  blue: 'text-blue-700 bg-blue-50',
  gray: 'text-gray-600 bg-gray-100',
};

const DOT: Record<Tone, string> = {
  green: 'bg-green-500',
  yellow: 'bg-yellow-500',
  red: 'bg-red-500',
  blue: 'bg-blue-500',
  gray: 'bg-gray-400',
};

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
      <span class="w-1.5 h-1.5 rounded-full" [ngClass]="dotClass" aria-hidden="true"></span>
      {{ status | runnerStatus }}
    </span>
  `,
})
export class StatusBadgeComponent {
  @Input() status = '';

  private get tone(): Tone {
    return TONES[this.status] ?? 'gray';
  }

  get badgeClass(): string {
    return BADGE[this.tone];
  }

  get dotClass(): string {
    return DOT[this.tone];
  }
}
