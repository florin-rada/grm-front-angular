import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FilterBarComponent } from '../../../../shared/ui/filters/filter-bar.component';
import { ActiveFilter, FilterDefinition } from '../../../../shared/models/filter.model';
import { RunnerFilter } from '../../models/runner.model';

@Component({
  selector: 'app-runner-filters',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FilterBarComponent],
  template: `
    <app-filter-bar
      [filters]="filterDefinitions"
      [activeFilters]="activeFilters"
      (filterChange)="onFilterChange($event)"
      (filterClear)="onClearAll()"
    ></app-filter-bar>
  `,
})
export class RunnerFiltersComponent implements OnChanges {
  @Input() teams: string[] = [];
  @Output() filterChange = new EventEmitter<RunnerFilter>();

  filterDefinitions: FilterDefinition[] = [];
  activeFilters: ActiveFilter[] = [];

  private readonly baseFilters: FilterDefinition[] = [
    {
      field: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'All', value: '' },
        { label: 'Active', value: 'active' },
        { label: 'Idle', value: 'idle' },
        { label: 'Offline', value: 'offline' },
        { label: 'Paused', value: 'paused' },
      ],
    },
  ];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['teams']) {
      this.filterDefinitions = [
        ...this.baseFilters,
        {
          field: 'team',
          label: 'Team',
          type: 'select',
          options: [
            { label: 'All Teams', value: '' },
            ...this.teams.map(t => ({ label: t, value: t })),
          ],
        },
        {
          field: 'search',
          label: 'Search runners...',
          type: 'text',
        },
      ];
    }
  }

  onFilterChange(activeFilter: ActiveFilter): void {
    const idx = this.activeFilters.findIndex(f => f.field === activeFilter.field);
    if (idx >= 0) {
      this.activeFilters = [
        ...this.activeFilters.slice(0, idx),
        activeFilter,
        ...this.activeFilters.slice(idx + 1),
      ];
    } else {
      this.activeFilters = [...this.activeFilters, activeFilter];
    }
    this.emitFilter();
  }

  onClearAll(): void {
    this.activeFilters = [];
    this.filterChange.emit({});
  }

  private emitFilter(): void {
    const filter: RunnerFilter = {};
    for (const af of this.activeFilters) {
      if (af.value) {
        (filter as Record<string, string | number>)[af.field] = af.value;
      }
    }
    this.filterChange.emit(filter);
  }
}
