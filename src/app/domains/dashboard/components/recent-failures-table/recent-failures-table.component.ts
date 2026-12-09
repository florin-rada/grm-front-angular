import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Job } from '../../../../core/api/api.types';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';

@Component({
  selector: 'app-recent-failures-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, RouterLink, DataTableComponent, TableCellDirective, RelativeTimePipe],
  templateUrl: './recent-failures-table.component.html',
})
export class RecentFailuresTableComponent {
  @Input() jobs: Job[] | null = null;
  @Input() loading = false;

  readonly columns: TableColumn<Job>[] = [
    { field: 'name', header: 'Job', cell: (j) => j.name || '—' },
    { field: 'runner_id', header: 'Runner' },
    { field: 'branch', header: 'Branch', cell: (j) => j.branch || '—' },
    { field: 'finished_at', header: 'Finished' },
    { field: 'web_url', header: 'GitLab' },
  ];

  runnerLink(id: number): string {
    return APP_PATHS.runner(id);
  }
}
