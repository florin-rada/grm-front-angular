import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { AlertRule } from '../../../../core/api/api.types';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';
import { ALERT_RULE_TYPE_LABELS } from '../../models/settings.model';
import { SettingsValidationService } from '../../services/settings-validation.service';

export interface AlertRuleToggle {
  rule: AlertRule;
  enabled: boolean;
}

@Component({
  selector: 'app-alert-rules-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, TableCellDirective],
  template: `
    <app-data-table
      caption="Alert rules"
      idField="id"
      emptyMessage="No alert rules yet."
      [columns]="columns"
      [data]="rules"
      [loading]="loading"
      [rowClickable]="false"
    >
      <ng-template appTableCell="type" let-row>{{ typeLabel(row) }}</ng-template>
      <ng-template appTableCell="team" let-row>{{ teamName(row) }}</ng-template>
      <ng-template appTableCell="threshold" let-row>{{ threshold(row) }}</ng-template>
      <ng-template appTableCell="enabled" let-row>
        <input
          type="checkbox"
          aria-label="Enabled"
          [checked]="row.enabled"
          (click)="$event.stopPropagation()"
          (change)="toggled.emit({ rule: row, enabled: $any($event.target).checked })"
        />
      </ng-template>
      <ng-template appTableCell="actions" let-row>
        <button
          type="button"
          class="text-sm text-red-700 hover:underline"
          (click)="$event.stopPropagation(); remove.emit(row)"
        >
          Delete
        </button>
      </ng-template>
    </app-data-table>
  `,
})
export class AlertRulesTableComponent {
  private readonly validation = inject(SettingsValidationService);

  @Input() rules: AlertRule[] = [];
  @Input() loading = false;
  @Input() teamNames: Record<number, string> = {};
  @Output() toggled = new EventEmitter<AlertRuleToggle>();
  @Output() remove = new EventEmitter<AlertRule>();

  readonly columns: TableColumn<AlertRule>[] = [
    { field: 'type', header: 'Type' },
    { field: 'team', header: 'Team' },
    { field: 'threshold', header: 'Threshold' },
    { field: 'enabled', header: 'Enabled' },
    { field: 'actions', header: '' },
  ];

  typeLabel(r: AlertRule): string {
    return r.type ? ALERT_RULE_TYPE_LABELS[r.type] : '';
  }

  teamName(r: AlertRule): string {
    return r.team_id == null ? 'All my teams' : (this.teamNames[r.team_id] ?? `Team #${r.team_id}`);
  }

  threshold(r: AlertRule): string {
    if (r.threshold == null || !r.type) return '—';
    return `${r.threshold} ${this.validation.thresholdLabel(r.type)}`;
  }
}
