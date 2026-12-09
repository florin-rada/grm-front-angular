import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { KpiCardComponent } from '../../../../shared/ui/cards/kpi-card.component';
import { KpiItem } from '../../models/dashboard.model';

@Component({
  selector: 'app-kpi-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KpiCardComponent],
  templateUrl: './kpi-row.component.html',
})
export class KpiRowComponent {
  @Input() kpis: KpiItem[] | null = null;
  @Input() loading = false;

  readonly placeholders = Array.from({ length: 7 }, (_, i) => i);


  /** Text cue so the tone is not conveyed by the ring colour alone. */
  toneLabel(k: KpiItem): string | null {
    if (k.tone === 'bad') return 'Status: needs attention';
    if (k.tone === 'good') return 'Status: good';
    return null;
  }

  toneClass(k: KpiItem): string {
    if (k.tone === 'bad') return 'ring-2 ring-red-200 rounded-xl';
    if (k.tone === 'good') return 'ring-2 ring-green-200 rounded-xl';
    return '';
  }
}
