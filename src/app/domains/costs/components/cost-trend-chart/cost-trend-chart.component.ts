import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ChartSeries } from '../../../../shared/models/chart.model';
import { LineChartComponent } from '../../../../shared/ui/charts/line-chart.component';

@Component({
  selector: 'app-costs-trend-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LineChartComponent, NgIf],
  templateUrl: './cost-trend-chart.component.html',
})
export class CostsTrendChartComponent {
  /** One series per currency (server aggregated). */
  @Input() data: ChartSeries[] | null = null;
  @Input() loading = false;

  get names(): string {
    return (this.data ?? []).map((s) => s.name).join(', ');
  }
}
