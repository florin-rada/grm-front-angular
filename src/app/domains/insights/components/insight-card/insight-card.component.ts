import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { Insight } from '../../models/insight.model';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { StatusBadgeComponent } from '../../../../shared/ui/badges/status-badge.component';

@Component({
  selector: 'app-insight-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, ButtonComponent, StatusBadgeComponent],
  template: `
    <div class="bg-white border border-gray-200 rounded-xl p-4 flex flex-col gap-2">
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-2">
          <span class="text-lg">{{ typeIcon }}</span>
          <app-status-badge [status]="severityStatus"></app-status-badge>
        </div>
        <button
          class="text-gray-400 hover:text-gray-600 text-xs"
          (click)="dismissed.emit(insight.id)"
          aria-label="Dismiss insight"
        >
          ✕
        </button>
      </div>

      <h3 class="font-semibold text-gray-900 text-sm">{{ insight.title }}</h3>
      <p class="text-sm text-gray-600">{{ insight.description }}</p>

      <div *ngIf="insight.actionable && insight.suggestedAction" class="flex items-center gap-2 mt-1">
        <span class="text-xs text-gray-500">Suggested: {{ insight.suggestedAction }}</span>
        <app-button variant="secondary" size="sm" (click)="actionTaken.emit(insight.id)">
          Take Action
        </app-button>
      </div>
    </div>
  `,
})
export class InsightCardComponent {
  @Input() insight!: Insight;
  @Output() dismissed = new EventEmitter<string>();
  @Output() actionTaken = new EventEmitter<string>();

  get typeIcon(): string {
    const icons: Record<Insight['type'], string> = {
      optimization: '⚡',
      anomaly: '🔴',
      warning: '⚠️',
      info: 'ℹ️',
    };
    return icons[this.insight.type];
  }

  get severityStatus(): 'active' | 'warning' | 'offline' | 'idle' {
    const map: Record<Insight['severity'], 'active' | 'warning' | 'offline' | 'idle'> = {
      high: 'offline',
      medium: 'warning',
      low: 'idle',
    };
    return map[this.insight.severity];
  }
}
