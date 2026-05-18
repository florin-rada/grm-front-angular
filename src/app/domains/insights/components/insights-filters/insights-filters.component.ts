import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { NgClass, NgFor } from '@angular/common';
import { InsightFilter } from '../../models/insight.model';

interface FilterOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-insights-filters',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, NgFor],
  templateUrl: './insights-filters.component.html',
})
export class InsightsFiltersComponent {
  @Input() activeFilter: InsightFilter = {};
  @Output() filterChange = new EventEmitter<InsightFilter>();

  readonly typeOptions: FilterOption[] = [
    { label: 'All', value: '' },
    { label: 'Optimization', value: 'optimization' },
    { label: 'Anomaly', value: 'anomaly' },
    { label: 'Warning', value: 'warning' },
    { label: 'Info', value: 'info' },
  ];

  readonly severityOptions: FilterOption[] = [
    { label: 'All', value: '' },
    { label: 'High', value: 'high' },
    { label: 'Medium', value: 'medium' },
    { label: 'Low', value: 'low' },
  ];

  trackByValue = (_: number, opt: FilterOption) => opt.value;

  onTypeChange(value: string): void {
    this.filterChange.emit({ ...this.activeFilter, type: value || undefined });
  }

  onSeverityChange(value: string): void {
    this.filterChange.emit({ ...this.activeFilter, severity: value || undefined });
  }
}
