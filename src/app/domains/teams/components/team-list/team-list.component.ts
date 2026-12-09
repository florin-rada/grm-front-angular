import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TeamSummary } from '../../../../core/api/api.types';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';

export type TeamRow = TeamSummary & { id: number };

@Component({
  selector: 'app-team-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, DataTableComponent, TableCellDirective],
  template: `
    <app-data-table
      caption="Teams"
      idField="id"
      emptyMessage="You are not a member of any team yet."
      [columns]="columns"
      [data]="rows"
      [loading]="loading"
      (rowClick)="onRow($event)"
    >
      <ng-template appTableCell="name" let-row>
        <a
          [attr.href]="'/teams/' + row.id"
          class="font-medium text-blue-700 hover:underline"
          (click)="$event.preventDefault()"
          >{{ row.team?.name }}</a
        >
        <span
          *ngIf="row.team?.is_personal"
          class="ml-2 px-2 py-0.5 rounded-full text-xs font-medium text-gray-600 bg-gray-100"
          >Personal</span
        >
      </ng-template>
    </app-data-table>
  `,
})
export class TeamListComponent {
  @Input() set teams(v: TeamSummary[]) {
    this.rows = v.filter((t) => t.team?.id !== undefined).map((t) => ({ ...t, id: t.team!.id as number }));
  }
  @Input() loading = false;
  @Output() selected = new EventEmitter<number>();

  rows: TeamRow[] = [];

  readonly columns: TableColumn<TeamRow>[] = [
    { field: 'name', header: 'Name' },
    { field: 'role', header: 'Your role' },
    { field: 'member_count', header: 'Members', cell: (r) => String(r.member_count ?? 0) },
    { field: 'runner_count', header: 'Runners', cell: (r) => String(r.runner_count ?? 0) },
  ];

  onRow(row: unknown): void {
    this.selected.emit((row as TeamRow).id);
  }
}
