import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { SkeletonBlockComponent } from '../../../../shared/ui/loaders/skeleton-block.component';
import { EmptyStateComponent } from '../../../../shared/ui/states/empty-state.component';
import { BubbleSeries } from '../../models/report.model';

/** Tag breakdown: x = job count, y = failure rate %, bubble size = average duration (ADR-0014). */
@Component({
  selector: 'app-correlation-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, NgxChartsModule, SkeletonBlockComponent, EmptyStateComponent],
  templateUrl: './correlation-chart.component.html',
})
export class CorrelationChartComponent {
  @Input() data: BubbleSeries[] | null = null;
  @Input() loading = false;
}
