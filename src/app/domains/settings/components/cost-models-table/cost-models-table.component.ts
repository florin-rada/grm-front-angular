import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CostModel } from '../../../../core/api/api.types';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';
import { COST_MODEL_TYPE_LABELS, costModelScope } from '../../models/settings.model';

@Component({
  selector: 'app-cost-models-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, TableCellDirective],
  template: `
    <app-data-table
      caption="Cost models"
      idField="id"
      emptyMessage="No cost models yet. Jobs without a cost model are not priced."
      [columns]="columns"
      [data]="models"
      [loading]="loading"
      [rowClickable]="false"
    >
      <ng-template appTableCell="type" let-row>{{ typeLabel(row) }}</ng-template>
      <ng-template appTableCell="scope" let-row>{{ scope(row) }}</ng-template>
      <ng-template appTableCell="rate" let-row>{{ row.rate }} {{ row.currency }} / min</ng-template>
      <ng-template appTableCell="actions" let-row>
        @if (canManage(row)) {
          <div class="flex gap-2">
            <button
              type="button"
              class="text-sm text-blue-700 hover:underline"
              (click)="$event.stopPropagation(); edit.emit(row)"
            >
              Edit
            </button>
            <button
              type="button"
              class="text-sm text-red-700 hover:underline"
              (click)="$event.stopPropagation(); remove.emit(row)"
            >
              Delete
            </button>
          </div>
        }
      </ng-template>
    </app-data-table>
  `,
})
export class CostModelsTableComponent {
  @Input() models: CostModel[] = [];
  @Input() loading = false;
  @Input() teamNames: Record<number, string> = {};
  @Input() runnerNames: Record<number, string> = {};
  @Input() canManage: (m: CostModel) => boolean = () => false;
  @Output() edit = new EventEmitter<CostModel>();
  @Output() remove = new EventEmitter<CostModel>();

  readonly columns: TableColumn<CostModel>[] = [
    { field: 'type', header: 'Type' },
    { field: 'scope', header: 'Scope' },
    { field: 'rate', header: 'Rate' },
    { field: 'actions', header: '' },
  ];

  typeLabel(m: CostModel): string {
    return m.type ? COST_MODEL_TYPE_LABELS[m.type] : '';
  }

  scope(m: CostModel): string {
    return costModelScope(m, this.teamNames, this.runnerNames);
  }
}
