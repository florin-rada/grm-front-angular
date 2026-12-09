import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { PieChartComponent } from '../../../../shared/ui/charts/pie-chart.component';
import { ChartDataPoint } from '../../../../shared/models/chart.model';

@Component({
  selector: 'app-cost-distribution-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PieChartComponent],
  templateUrl: './cost-distribution-chart.component.html',
})
export class CostDistributionChartComponent {
  @Input() data: ChartDataPoint[] | null = null;
  @Input() loading = false;
  @Input() currencies: string[] = [];
  @Input() currency: string | null = null;
  @Output() currencyChange = new EventEmitter<string>();

}
