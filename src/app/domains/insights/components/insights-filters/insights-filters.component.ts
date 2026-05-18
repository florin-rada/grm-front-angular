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
  template: `
    <div class="flex flex-wrap gap-4 items-center">
      <!-- Type filter -->
      <div class="flex items-center gap-1">
        <span class="text-xs text-gray-500 mr-1">Type:</span>
        <button
          *ngFor="let opt of typeOptions; trackBy: trackByValue"
          class="px-3 py-1 rounded-full text-xs font-medium border transition-colors"
          [ngClass]="activeFilter.type === opt.value || (!activeFilter.type && opt.value === '')
            ? 'bg-blue-600 text-white border-blue-600'
            : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'"
          (click)="onTypeChange(opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>

      <!-- Severity filter -->
      <div class="flex items-center gap-1">
        <span class="text-xs text-gray-500 mr-1">Severity:</span>
        <button
          *ngFor="let opt of severityOptions; trackBy: trackByValue"
          class="px-3 py-1 rounded-full text-xs font-medium border transition-colors"
          [ngClass]="activeFilter.severity === opt.value || (!activeFilter.severity && opt.value === '')
            ? 'bg-blue-600 text-white border-blue-600'
            : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'"
          (click)="onSeverityChange(opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>
  `,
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
