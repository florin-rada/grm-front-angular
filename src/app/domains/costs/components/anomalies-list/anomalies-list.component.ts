import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Anomaly } from '../../../../core/api/api.types';
import { MoneyPipe } from '../../../../shared/pipes/money.pipe';
import { SkeletonBlockComponent } from '../../../../shared/ui/loaders/skeleton-block.component';

@Component({
  selector: 'app-anomalies-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor, NgIf, MoneyPipe, SkeletonBlockComponent],
  templateUrl: './anomalies-list.component.html',
})
export class AnomaliesListComponent {
  @Input() anomalies: Anomaly[] | null = null;
  @Input() loading = false;

  trackByIndex = (i: number) => i;

  day(a: Anomaly): string {
    return (a.day ?? '').slice(0, 10);
  }

  pct(a: Anomaly): string {
    return `+${a.pct_above ?? 0}%`;
  }
}
