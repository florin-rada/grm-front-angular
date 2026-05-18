import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { FilterBarComponent } from '../../../../shared/ui/filters/filter-bar.component';
import { FilterDefinition, ActiveFilter } from '../../../../shared/models/filter.model';
import { ReportFilter } from '../../models/report.model';

@Component({
  selector: 'app-reports-filters',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FilterBarComponent],
  templateUrl: './reports-filters.component.html',
})
export class ReportsFiltersComponent {
  @Input() teams: string[] = [];
  @Input() projects: string[] = [];
  @Output() filterChange = new EventEmitter<ReportFilter>();

  activeFilters: ActiveFilter[] = [];

  get filterDefs(): FilterDefinition[] {
    return [
      {
        field: 'dateRange',
        label: 'Date Range',
        type: 'select',
        options: [
          { label: 'Last 7 days', value: 'last7d' },
          { label: 'Last 30 days', value: 'last30d' },
          { label: 'Last 90 days', value: 'last90d' },
        ],
      },
      {
        field: 'team',
        label: 'Team',
        type: 'select',
        options: this.teams.map((t) => ({ label: t, value: t })),
      },
      {
        field: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { label: 'Success', value: 'success' },
          { label: 'Failed', value: 'failed' },
          { label: 'Cancelled', value: 'cancelled' },
        ],
      },
    ];
  }

  onFilterChange(active: ActiveFilter): void {
    const idx = this.activeFilters.findIndex((f) => f.field === active.field);
    if (active.value == null || active.value === '') {
      this.activeFilters = this.activeFilters.filter((f) => f.field !== active.field);
    } else if (idx >= 0) {
      this.activeFilters = this.activeFilters.map((f) =>
        f.field === active.field ? active : f,
      );
    } else {
      this.activeFilters = [...this.activeFilters, active];
    }
    this.emitFilter();
  }

  onClear(): void {
    this.activeFilters = [];
    this.filterChange.emit({});
  }

  private emitFilter(): void {
    const get = (field: string) =>
      this.activeFilters.find((f) => f.field === field)?.value as string | undefined;
    this.filterChange.emit({
      team: get('team'),
      status: get('status'),
    });
  }
}
