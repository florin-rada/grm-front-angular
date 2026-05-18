import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { LineChartComponent } from '../../../../shared/ui/charts/line-chart.component';
import { ChartSeries } from '../../../../shared/models/chart.model';

@Component({
  selector: 'app-cost-trend-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LineChartComponent],
  template: `
    <div class="bg-white border rounded-xl p-4">
      <h3 class="text-sm font-semibold text-gray-700 mb-3">Cost Trend (30 days)</h3>
      <app-line-chart
        [data]="data"
        xAxisLabel="Date"
        yAxisLabel="Cost (USD)"
        [loading]="loading"
      ></app-line-chart>
    </div>
  `,
})
export class CostTrendChartComponent {
  @Input() data: ChartSeries[] | null = null;
  @Input() loading = false;
}
