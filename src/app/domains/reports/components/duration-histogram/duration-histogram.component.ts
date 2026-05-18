import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { BarChartComponent } from '../../../../shared/ui/charts/bar-chart.component';
import { ChartDataPoint } from '../../../../shared/models/chart.model';
import { DurationBucket } from '../../models/report.model';

@Component({
  selector: 'app-duration-histogram',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, BarChartComponent],
  templateUrl: './duration-histogram.component.html',
})
export class DurationHistogramComponent {
  @Input() data: DurationBucket[] | null = null;
  @Input() loading = false;

  get chartData(): ChartDataPoint[] | null {
    if (!this.data) return null;
    return this.data.map((d) => ({ name: d.range, value: d.count }));
  }
}
