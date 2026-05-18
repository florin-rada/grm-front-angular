import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { ChartDataPoint } from '../../models/chart.model';
import { SkeletonBlockComponent } from '../loaders/skeleton-block.component';
import { EmptyStateComponent } from '../states/empty-state.component';

@Component({
  selector: 'app-bar-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, NgxChartsModule, SkeletonBlockComponent, EmptyStateComponent],
  template: `
    <div class="w-full">
      <app-skeleton-block *ngIf="loading" height="300px"></app-skeleton-block>

      <app-empty-state
        *ngIf="!loading && (!data || data.length === 0)"
        message="No data available"
      ></app-empty-state>

      <ngx-charts-bar-vertical
        *ngIf="!loading && data && data.length > 0"
        [results]="data"
        [xAxis]="true"
        [yAxis]="true"
        [xAxisLabel]="xAxisLabel"
        [yAxisLabel]="yAxisLabel"
        [legend]="false"
      ></ngx-charts-bar-vertical>
    </div>
  `,
})
export class BarChartComponent {
  @Input() data: ChartDataPoint[] | null = null;
  @Input() xAxisLabel = '';
  @Input() yAxisLabel = '';
  @Input() loading = false;
}
