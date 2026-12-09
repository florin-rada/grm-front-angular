import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { MoneyPipe } from '../../../../shared/pipes/money.pipe';
import { KpiCardComponent } from '../../../../shared/ui/cards/kpi-card.component';
import { EfficiencyMetric } from '../../models/cost.model';

@Component({
  selector: 'app-efficiency-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KpiCardComponent, NgIf, MoneyPipe],
  templateUrl: './efficiency-panel.component.html',
})
export class EfficiencyPanelComponent {
  @Input() metrics: EfficiencyMetric | null = null;
  @Input() loading = false;
}
