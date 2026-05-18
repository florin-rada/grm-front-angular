import { NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { StatusBadgeComponent } from '../../../../shared/ui/badges/status-badge.component';
import { InsightsFeedComponent } from '../../../insights/components/insights-feed/insights-feed.component';
import { CostFormatPipe } from '../../../../shared/pipes/cost-format.pipe';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import { Runner } from '../../models/runner.model';
import { Insight } from '../../../insights/models/insight.model';

@Component({
  selector: 'app-runner-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, NgFor, StatusBadgeComponent, InsightsFeedComponent, CostFormatPipe, RelativeTimePipe],
  template: `
    <div *ngIf="!loading && runner; else loadingTpl">
      <div class="space-y-3 mb-6">
        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-500 w-24">Status</span>
          <app-status-badge [status]="runner.status"></app-status-badge>
        </div>

        <div class="flex items-start gap-2">
          <span class="text-sm text-gray-500 w-24">Tags</span>
          <div class="flex flex-wrap gap-1">
            <span
              *ngFor="let tag of runner.tags; trackBy: trackByTag"
              class="px-2 py-0.5 rounded bg-gray-100 text-xs text-gray-700"
            >{{ tag }}</span>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-500 w-24">Team</span>
          <span class="text-sm text-gray-900">{{ runner.team }}</span>
        </div>

        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-500 w-24">IP Address</span>
          <span class="text-sm font-mono text-gray-900">{{ runner.ipAddress }}</span>
        </div>

        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-500 w-24">Version</span>
          <span class="text-sm text-gray-900">{{ runner.version }}</span>
        </div>

        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-500 w-24">Cost MTD</span>
          <span class="text-sm font-semibold text-gray-900">{{ runner.costMtd | costFormat }}</span>
        </div>

        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-500 w-24">Last Job</span>
          <span class="text-sm text-gray-900">{{ runner.lastJobAt | relativeTime }}</span>
        </div>
      </div>

      <div class="border-t border-gray-100 pt-4">
        <h3 class="text-sm font-semibold text-gray-700 mb-3">Insights</h3>
        <app-insights-feed [insights]="insights" [loading]="false"></app-insights-feed>
      </div>
    </div>

    <ng-template #loadingTpl>
      <div class="flex items-center justify-center py-8 text-gray-400 text-sm">
        <span *ngIf="loading">Loading...</span>
        <span *ngIf="!loading && !runner">No runner selected</span>
      </div>
    </ng-template>
  `,
})
export class RunnerSummaryComponent {
  @Input() runner: Runner | null = null;
  @Input() insights: Insight[] | null = null;
  @Input() loading = false;

  trackByTag = (_: number, tag: string) => tag;
}
