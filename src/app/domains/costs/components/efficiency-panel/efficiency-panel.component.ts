import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { CostFormatPipe } from '../../../../shared/pipes/cost-format.pipe';
import { KpiCardComponent } from '../../../../shared/ui/cards/kpi-card.component';
import { EfficiencyMetric } from '../../models/cost.model';

@Component({
  selector: 'app-efficiency-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KpiCardComponent, NgIf, CostFormatPipe],
  template: `
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <app-kpi-card
        title="Utilization"
        [value]="metrics ? metrics.utilization + '%' : null"
        [loading]="loading"
      ></app-kpi-card>

      <app-kpi-card
        title="Idle Cost"
        [value]="metrics ? metrics.idleCostPercent + '%' : null"
        [loading]="loading"
      ></app-kpi-card>

      <app-kpi-card
        title="Avg Cost / Job"
        [value]="metrics ? (metrics.avgCostPerJob | costFormat) : null"
        [loading]="loading"
      ></app-kpi-card>
    </div>
  `,
})
export class EfficiencyPanelComponent {
  @Input() metrics: EfficiencyMetric | null = null;
  @Input() loading = false;
}
