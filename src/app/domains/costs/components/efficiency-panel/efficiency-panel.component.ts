import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Money } from '../../../../core/api/api.types';
import { MoneyPipe } from '../../../../shared/pipes/money.pipe';
import { KpiCardComponent } from '../../../../shared/ui/cards/kpi-card.component';
import { EfficiencyMetric } from '../../models/cost.model';

@Component({
  selector: 'app-efficiency-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KpiCardComponent, MoneyPipe],
  templateUrl: './efficiency-panel.component.html',
})
export class EfficiencyPanelComponent {
  @Input() metrics: EfficiencyMetric | null = null;
  /** Report totals, one entry per currency. */
  @Input() totals: Money[] | null = null;
  @Input() loading = false;

  get utilization(): string | null {
    const v = this.metrics?.avgUtilizationPct;
    return v === null || v === undefined ? null : `${v}%`;
  }

  get unpricedShare(): string | null {
    return this.metrics ? `${this.metrics.unpricedSharePct}%` : null;
  }
}
