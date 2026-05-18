import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { PieChartComponent } from '../../../../shared/ui/charts/pie-chart.component';
import { ChartDataPoint } from '../../../../shared/models/chart.model';

@Component({
  selector: 'app-cost-distribution-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PieChartComponent],
  template: `
    <div class="bg-white border rounded-xl p-4">
      <h3 class="text-sm font-semibold text-gray-700 mb-3">Cost by Team</h3>
      <app-pie-chart
        [data]="data"
        [loading]="loading"
      ></app-pie-chart>
    </div>
  `,
})
export class CostDistributionChartComponent {
  @Input() data: ChartDataPoint[] | null = null;
  @Input() loading = false;
}
