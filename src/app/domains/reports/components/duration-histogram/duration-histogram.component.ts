import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ChartDataPoint } from '../../../../shared/models/chart.model';
import { BarChartComponent } from '../../../../shared/ui/charts/bar-chart.component';

/** Average job duration per time bucket (the API has no per-job duration distribution, ADR-0014). */
@Component({
  selector: 'app-duration-histogram',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BarChartComponent],
  templateUrl: './duration-histogram.component.html',
})
export class DurationHistogramComponent {
  @Input() data: ChartDataPoint[] | null = null;
  @Input() loading = false;
}
