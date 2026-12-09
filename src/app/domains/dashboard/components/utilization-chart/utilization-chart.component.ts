import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ChartDataPoint } from '../../../../shared/models/chart.model';
import { BarChartComponent } from '../../../../shared/ui/charts/bar-chart.component';

@Component({
  selector: 'app-utilization-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BarChartComponent],
  templateUrl: './utilization-chart.component.html',
})
export class UtilizationChartComponent {
  @Input() data: ChartDataPoint[] | null = null;
  @Input() loading = false;
}
