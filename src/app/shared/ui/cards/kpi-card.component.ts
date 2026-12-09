import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Delta } from '../../models/chart.model';
import { SkeletonBlockComponent } from '../loaders/skeleton-block.component';

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, SkeletonBlockComponent],
  template: `
    <div class="bg-white rounded-xl border border-gray-200 p-4 flex flex-col gap-2">
      <span class="text-xs text-gray-500 uppercase tracking-wide">{{ title }}</span>

      @if (!loading) {
        <span class="text-2xl font-bold text-gray-900">{{ value ?? '—' }}</span>
        @if (delta) {
          <div
            class="flex items-center gap-1 text-xs font-medium"
            [ngClass]="
              delta.direction === 'up'
                ? 'text-red-600'
                : delta.direction === 'down'
                  ? 'text-green-600'
                  : 'text-gray-400'
            "
          >
            <span>{{
              delta.direction === 'up' ? '▲' : delta.direction === 'down' ? '▼' : '—'
            }}</span>
            <span>{{ delta.percent }}%</span>
          </div>
        }
      } @else {
        <app-skeleton-block height="2rem"></app-skeleton-block>
        <app-skeleton-block height="1rem" width="40%"></app-skeleton-block>
      }
    </div>
  `,
})
export class KpiCardComponent {
  @Input() title!: string;
  @Input() value: string | number | null = null;
  @Input() delta: Delta | null = null;
  @Input() loading = false;
  @Input() icon: string | null = null;
}
