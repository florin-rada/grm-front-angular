import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { ChartDataPoint } from '../../models/chart.model';
import { SkeletonBlockComponent } from '../loaders/skeleton-block.component';
import { EmptyStateComponent } from '../states/empty-state.component';

@Component({
  selector: 'app-pie-chart',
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
        <ngx-charts-pie-chart
          [results]="data"
          [legend]="true"
          [labels]="true"
        ></ngx-charts-pie-chart>
      }
    </div>
  `,
})
export class PieChartComponent {
  @Input() data: ChartDataPoint[] | null = null;
  @Input() loading = false;
}
