import { NgIf, NgFor } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { MoneyPipe } from '../../../../shared/pipes/money.pipe';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { ExpensiveJob } from '../../models/cost.model';

@Component({
  selector: 'app-expensive-jobs-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, NgIf, NgFor, MoneyPipe, DurationPipe],
  templateUrl: './expensive-jobs-table.component.html',
})
export class ExpensiveJobsTableComponent {
  @Input() jobs: ExpensiveJob[] | null = null;
  @Input() loading = false;

  readonly skeletonRows = Array(5).fill(0);
  readonly skeletonCols = Array(6).fill(0);

  trackByJobId = (_: number, job: ExpensiveJob) => job.jobId;
  trackByIndex = (i: number) => i;
}
