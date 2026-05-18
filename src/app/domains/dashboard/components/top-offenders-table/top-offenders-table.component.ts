import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { CostFormatPipe } from '../../../../shared/pipes/cost-format.pipe';
import { TopOffender } from '../../models/dashboard.model';

@Component({
  selector: 'app-top-offenders-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, DataTableComponent, CostFormatPipe],
  templateUrl: './top-offenders-table.component.html',
})
export class TopOffendersTableComponent {
  @Input() offenders: TopOffender[] | null = null;
  @Input() loading = false;
  @Output() runnerSelected = new EventEmitter<string>();

  readonly columns: TableColumn[] = [
    { field: 'runnerName', header: 'Runner' },
    { field: 'team', header: 'Team' },
    { field: 'cost', header: 'Cost MTD', sortable: true },
    { field: 'jobCount', header: 'Jobs' },
  ];

  readonly trackByField = 'runnerId';

  onRowClick(row: unknown): void {
    this.runnerSelected.emit((row as TopOffender).runnerId);
  }
}
