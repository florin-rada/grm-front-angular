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
  template: `
    <div class="bg-white border rounded-xl p-4">
      <h3 class="text-sm font-semibold text-gray-700 mb-3">Top Cost Offenders</h3>
      <app-data-table
        [columns]="columns"
        [data]="offenders ?? []"
        [loading]="loading"
        [idField]="trackByField"
        (rowClick)="onRowClick($event)"
      ></app-data-table>
    </div>
  `,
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
