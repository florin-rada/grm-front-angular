import { NgClass, NgFor, NgIf, TitleCasePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { CostFormatPipe } from '../../../../shared/pipes/cost-format.pipe';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { AggregateCost, CostBreakdown } from '../../models/cost.model';

interface BreakdownRow {
  name: string;
  cost: string;
  delta: string;
  deltaDirection: 'up' | 'down' | 'flat';
}

@Component({
  selector: 'app-cost-breakdown-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, NgIf, NgFor, CostFormatPipe, NgClass, TitleCasePipe],
  template: `
    <div class="bg-white rounded-xl border border-gray-200 p-4">
      <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">
        Cost Breakdown by {{ groupBy | titlecase }}
      </h2>

      <div class="overflow-x-auto rounded-lg border border-gray-200">
        <table class="w-full text-sm text-left">
          <thead class="bg-gray-50 text-gray-600 uppercase text-xs">
            <tr>
              <th class="px-4 py-3 font-medium">Name</th>
              <th class="px-4 py-3 font-medium">Cost</th>
              <th class="px-4 py-3 font-medium">Change</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 bg-white">
            <ng-container *ngIf="loading">
              <tr *ngFor="let i of skeletonRows; trackBy: trackByIndex" class="animate-pulse">
                <td class="px-4 py-3"><div class="h-4 bg-gray-200 rounded w-32"></div></td>
                <td class="px-4 py-3"><div class="h-4 bg-gray-200 rounded w-20"></div></td>
                <td class="px-4 py-3"><div class="h-4 bg-gray-200 rounded w-16"></div></td>
              </tr>
            </ng-container>

            <ng-container *ngIf="!loading">
              <tr *ngFor="let item of activeRows; trackBy: trackByName" class="hover:bg-gray-50">
                <td class="px-4 py-3 text-gray-800 font-medium">{{ item.name }}</td>
                <td class="px-4 py-3 text-gray-700">{{ item.cost | costFormat }}</td>
                <td class="px-4 py-3">
                  <span
                    [ngClass]="{
                      'text-red-600': item.delta.direction === 'up',
                      'text-green-600': item.delta.direction === 'down',
                      'text-gray-400': item.delta.direction === 'flat'
                    }"
                    class="flex items-center gap-1 text-xs font-medium"
                  >
                    <span>{{ item.delta.direction === 'up' ? '▲' : item.delta.direction === 'down' ? '▼' : '—' }}</span>
                    <span>{{ item.delta.percent }}%</span>
                  </span>
                </td>
              </tr>

              <tr *ngIf="activeRows.length === 0">
                <td colspan="3" class="px-4 py-8 text-center text-gray-400 text-sm">No data available</td>
              </tr>
            </ng-container>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class CostBreakdownTableComponent {
  @Input() breakdown: CostBreakdown | null = null;
  @Input() groupBy: 'team' | 'project' | 'runner' = 'team';
  @Input() loading = false;

  readonly skeletonRows = Array(4).fill(0);

  get activeRows(): AggregateCost[] {
    if (!this.breakdown) return [];
    const map: Record<string, AggregateCost[]> = {
      team: this.breakdown.byTeam,
      project: this.breakdown.byProject,
      runner: this.breakdown.byRunner,
    };
    return map[this.groupBy] ?? [];
  }

  trackByName = (_: number, item: AggregateCost) => item.name;
  trackByIndex = (i: number) => i;
}
