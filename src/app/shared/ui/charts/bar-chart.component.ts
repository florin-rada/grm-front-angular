import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { ChartDataPoint } from '../../models/chart.model';
import { SkeletonBlockComponent } from '../loaders/skeleton-block.component';
import { EmptyStateComponent } from '../states/empty-state.component';

@Component({
  selector: 'app-bar-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgxChartsModule, SkeletonBlockComponent, EmptyStateComponent],
  template: `
    <div class="w-full">
      @if (loading) {
        <app-skeleton-block height="300px"></app-skeleton-block>
      }

      @if (!loading && (!data || data.length === 0)) {
        <app-empty-state message="No data available"></app-empty-state>
      }

      @if (!loading && data && data.length > 0) {
        <ngx-charts-bar-vertical
          [results]="data"
          [xAxis]="true"
          [yAxis]="true"
          [xAxisLabel]="xAxisLabel"
          [yAxisLabel]="yAxisLabel"
          [legend]="false"
        ></ngx-charts-bar-vertical>
      }
    </div>
  `,
})
export class BarChartComponent {
  @Input() data: ChartDataPoint[] | null = null;
  @Input() xAxisLabel = '';
  @Input() yAxisLabel = '';
  @Input() loading = false;
}
