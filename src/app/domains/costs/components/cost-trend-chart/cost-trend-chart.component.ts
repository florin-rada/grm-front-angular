import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { ChartSeries } from '../../../../shared/models/chart.model';
import { LineChartComponent } from '../../../../shared/ui/charts/line-chart.component';

@Component({
  selector: 'app-costs-trend-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LineChartComponent, NgIf],
  template: `
    <div class="bg-white rounded-xl border border-gray-200 p-4">
      <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Cost Trend</h2>
      <app-line-chart
        [data]="data"
        [loading]="loading"
        xAxisLabel="Date"
        yAxisLabel="Daily Cost (USD)"
      ></app-line-chart>
    </div>
  `,
})
export class CostsTrendChartComponent {
  @Input() data: ChartSeries[] | null = null;
  @Input() loading = false;
}
