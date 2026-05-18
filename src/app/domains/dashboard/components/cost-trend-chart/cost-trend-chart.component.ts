import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { LineChartComponent } from '../../../../shared/ui/charts/line-chart.component';
import { ChartSeries } from '../../../../shared/models/chart.model';

@Component({
  selector: 'app-cost-trend-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LineChartComponent],
  templateUrl: './cost-trend-chart.component.html',
})
export class CostTrendChartComponent {
  @Input() data: ChartSeries[] | null = null;
  @Input() loading = false;
}
