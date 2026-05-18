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
  templateUrl: './insight-card.component.html',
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
