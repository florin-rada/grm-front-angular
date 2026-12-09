import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgFor } from '@angular/common';
import { INSIGHT_SEVERITIES, INSIGHT_TYPES } from '../../../../core/api/api.types';
import { FilterOption } from '../../../../shared/models/filter.model';
import { InsightQuery, InsightStatusFilter } from '../../models/insight-view.model';

const TYPE_LABELS: Record<string, string> = {
  idle: 'Idle',
  zombie: 'Unreachable',
  underutilized: 'Underutilized',
  high_failure_rate: 'High failure rate',
  cost_spike: 'Cost spike',
  sync_failure: 'Sync failure',
};

@Component({
  selector: 'app-insights-filters',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor],
  templateUrl: './insights-filters.component.html',
})
export class InsightsFiltersComponent {
  @Input({ required: true }) query!: InsightQuery;
  @Input() runners: FilterOption[] = [];
  @Output() queryChange = new EventEmitter<InsightQuery>();

  readonly statusOptions: { label: string; value: InsightStatusFilter }[] = [
    { label: 'Open', value: 'open' },
    { label: 'Resolved', value: 'resolved' },
    { label: 'All', value: 'all' },
  ];
  readonly typeOptions = INSIGHT_TYPES.map((t) => ({ label: TYPE_LABELS[t] ?? t, value: t }));
  readonly severityOptions = INSIGHT_SEVERITIES.map((s) => ({
    label: s.charAt(0).toUpperCase() + s.slice(1),
    value: s,
  }));

  onStatus(value: string): void {
    this.queryChange.emit({ ...this.query, status: value as InsightStatusFilter });
  }

  onType(value: string): void {
    this.queryChange.emit({
      ...this.query,
      types: value ? [value as InsightQuery['types'][number]] : [],
    });
  }

  onSeverity(value: string): void {
    this.queryChange.emit({
      ...this.query,
      severities: value ? [value as InsightQuery['severities'][number]] : [],
    });
  }

  onRunner(value: string): void {
    this.queryChange.emit({ ...this.query, runner_ids: value ? [Number(value)] : [] });
  }
}
