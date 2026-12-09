import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { KpiCardComponent } from '../../../../shared/ui/cards/kpi-card.component';
import { KpiItem } from '../../models/dashboard.model';

@Component({
  selector: 'app-kpi-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor, NgIf, KpiCardComponent],
  templateUrl: './kpi-row.component.html',
})
export class KpiRowComponent {
  @Input() kpis: KpiItem[] | null = null;
  @Input() loading = false;

  readonly placeholders = Array.from({ length: 7 }, (_, i) => i);

  trackByLabel = (_: number, k: KpiItem) => k.label;
  trackByIndex = (i: number) => i;

  toneClass(k: KpiItem): string {
    if (k.tone === 'bad') return 'ring-2 ring-red-200 rounded-xl';
    if (k.tone === 'good') return 'ring-2 ring-green-200 rounded-xl';
    return '';
  }
}
