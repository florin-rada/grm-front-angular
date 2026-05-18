import { NgIf, NgFor } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { CostFormatPipe } from '../../../../shared/pipes/cost-format.pipe';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { ExpensiveJob } from '../../models/cost.model';

@Component({
  selector: 'app-expensive-jobs-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, NgIf, NgFor, CostFormatPipe, DurationPipe],
  template: `
    <div class="bg-white rounded-xl border border-gray-200 p-4">
      <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Most Expensive Jobs</h2>

      <div class="overflow-x-auto rounded-lg border border-gray-200">
        <table class="w-full text-sm text-left">
          <thead class="bg-gray-50 text-gray-600 uppercase text-xs">
            <tr>
              <th class="px-4 py-3 font-medium">Job ID</th>
              <th class="px-4 py-3 font-medium">Pipeline</th>
              <th class="px-4 py-3 font-medium">Project</th>
              <th class="px-4 py-3 font-medium">Runner</th>
              <th class="px-4 py-3 font-medium">Duration</th>
              <th class="px-4 py-3 font-medium">Cost</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 bg-white">
            <ng-container *ngIf="loading">
              <tr *ngFor="let i of skeletonRows; trackBy: trackByIndex" class="animate-pulse">
                <td *ngFor="let c of skeletonCols; trackBy: trackByIndex" class="px-4 py-3">
                  <div class="h-4 bg-gray-200 rounded w-24"></div>
                </td>
              </tr>
            </ng-container>

            <ng-container *ngIf="!loading && jobs">
              <tr *ngFor="let job of jobs; trackBy: trackByJobId" class="hover:bg-gray-50">
                <td class="px-4 py-3 text-gray-700 font-mono text-xs">{{ job.jobId }}</td>
                <td class="px-4 py-3 text-gray-700">{{ job.pipeline }}</td>
                <td class="px-4 py-3 text-gray-700">{{ job.project }}</td>
                <td class="px-4 py-3 text-gray-700">{{ job.runner }}</td>
                <td class="px-4 py-3 text-gray-600">{{ job.durationSeconds | duration }}</td>
                <td class="px-4 py-3 text-gray-800 font-medium">{{ job.cost | costFormat }}</td>
              </tr>
            </ng-container>

            <tr *ngIf="!loading && (!jobs || jobs.length === 0)">
              <td colspan="6" class="px-4 py-8 text-center text-gray-400 text-sm">No jobs available</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class ExpensiveJobsTableComponent {
  @Input() jobs: ExpensiveJob[] | null = null;
  @Input() loading = false;

  readonly skeletonRows = Array(5).fill(0);
  readonly skeletonCols = Array(6).fill(0);

  trackByJobId = (_: number, job: ExpensiveJob) => job.jobId;
  trackByIndex = (i: number) => i;
}
