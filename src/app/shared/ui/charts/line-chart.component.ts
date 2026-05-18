import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { ChartSeries } from '../../models/chart.model';
import { SkeletonBlockComponent } from '../loaders/skeleton-block.component';
import { EmptyStateComponent } from '../states/empty-state.component';

@Component({
  selector: 'app-line-chart',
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

      <ngx-charts-line-chart
        *ngIf="!loading && data && data.length > 0"
        [results]="data"
        [xAxis]="true"
        [yAxis]="true"
        [xAxisLabel]="xAxisLabel"
        [yAxisLabel]="yAxisLabel"
        [autoScale]="true"
        [timeline]="false"
        [legend]="false"
      ></ngx-charts-line-chart>
    </div>
  `,
})
export class LineChartComponent {
  @Input() data: ChartSeries[] | null = null;
  @Input() xAxisLabel = '';
  @Input() yAxisLabel = '';
  @Input() loading = false;
}
