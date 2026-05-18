import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { PieChartComponent } from '../../../../shared/ui/charts/pie-chart.component';
import { ChartDataPoint } from '../../../../shared/models/chart.model';
import { StatusBreakdown } from '../../models/report.model';

@Component({
  selector: 'app-status-breakdown-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, PieChartComponent],
  templateUrl: './status-breakdown-chart.component.html',
})
export class StatusBreakdownChartComponent {
  @Input() data: StatusBreakdown[] | null = null;
  @Input() loading = false;

  get chartData(): ChartDataPoint[] | null {
    if (!this.data) return null;
    return this.data.map((d) => ({ name: d.status, value: d.count }));
  }
}
