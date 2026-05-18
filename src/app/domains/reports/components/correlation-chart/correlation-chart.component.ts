import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { PageSpinnerComponent } from '../../../../shared/ui/loaders/page-spinner.component';
import { EmptyStateComponent } from '../../../../shared/ui/states/empty-state.component';
import { CorrelationPoint } from '../../models/report.model';

@Component({
  selector: 'app-correlation-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, NgFor, CurrencyPipe, PageSpinnerComponent, EmptyStateComponent],
  templateUrl: './correlation-chart.component.html',
})
export class CorrelationChartComponent {
  @Input() data: CorrelationPoint[] | null = null;
  @Input() loading = false;

  trackByLabel = (_: number, p: { label: string }) => p.label;

  get scaledPoints(): Array<{ cx: number; cy: number; label: string; rawX: number; rawY: number }> {
    if (!this.data || this.data.length === 0) return [];

    const xs = this.data.map((p) => p.x);
    const ys = this.data.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const rangeX = maxX - minX || 1;
    const rangeY = maxY - minY || 1;

    // Map x to [45, 385], y to [15, 265] (inverted for SVG)
    return this.data.map((p) => ({
      cx: 45 + ((p.x - minX) / rangeX) * 340,
      cy: 265 - ((p.y - minY) / rangeY) * 250,
      label: p.label,
      rawX: p.x,
      rawY: p.y,
    }));
  }
}
