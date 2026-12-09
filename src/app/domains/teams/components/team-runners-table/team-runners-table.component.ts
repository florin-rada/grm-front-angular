import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TeamRunner } from '../../../../core/api/api.types';
import { StatusBadgeComponent } from '../../../../shared/ui/badges/status-badge.component';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';

type RunnerRow = TeamRunner & { id: number };

@Component({
  selector: 'app-team-runners-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, TableCellDirective, StatusBadgeComponent],
  template: `
    <app-data-table
      caption="Team runners"
      idField="id"
      emptyMessage="No runners assigned to this team."
      [rowClickable]="false"
      [columns]="columns"
      [data]="rows"
      [loading]="loading"
    >
      <ng-template appTableCell="status" let-row>
        @if (row.runner?.status; as s) {
          <app-status-badge [status]="s"></app-status-badge>
        }
      </ng-template>
      <ng-template appTableCell="sharing" let-row>
        {{ row.is_shared ? 'Shared' : 'Exclusive' }}
      </ng-template>
      <ng-template appTableCell="actions" let-row>
        @if (canManage) {
          <span class="flex gap-3">
            <button
              type="button"
              class="text-sm text-blue-700 hover:underline"
              (click)="$event.stopPropagation(); sharingToggled.emit(row)"
            >
              {{ row.is_shared ? 'Make exclusive' : 'Make shared' }}
            </button>
            <button
              type="button"
              class="text-sm text-red-600 hover:underline"
              (click)="$event.stopPropagation(); unassigned.emit(row)"
            >
              Unassign
            </button>
          </span>
        }
      </ng-template>
    </app-data-table>
  `,
})
export class TeamRunnersTableComponent {
  @Input() set runners(v: TeamRunner[]) {
    this.rows = v.map((r) => ({ ...r, id: r.runner?.id as number }));
  }
  @Input() canManage = false;
  @Input() loading = false;
  @Output() sharingToggled = new EventEmitter<TeamRunner>();
  @Output() unassigned = new EventEmitter<TeamRunner>();

  rows: RunnerRow[] = [];

  readonly columns: TableColumn<RunnerRow>[] = [
    {
      field: 'description',
      header: 'Runner',
      cell: (r) => r.runner?.description || `Runner #${r.runner?.id}`,
    },
    { field: 'status', header: 'Status' },
    { field: 'sharing', header: 'Sharing' },
    { field: 'actions', header: '', width: '14rem' },
  ];
}
