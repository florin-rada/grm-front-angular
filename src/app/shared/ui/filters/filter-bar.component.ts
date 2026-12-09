import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { ActiveFilter, FilterDefinition, FilterOption } from '../../models/filter.model';

@Component({
  selector: 'app-filter-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap gap-3 items-center">
      @for (filter of filters; track filter.field) {
        @switch (filter.type) {
          <!-- Select -->
          @case ('select') {
            <select
              class="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              (change)="onSelectChange(filter.field, $any($event.target).value)"
            >
              <option value="">{{ filter.label }}</option>
              @for (opt of filter.options; track opt.value) {
                <option [value]="opt.value" [selected]="getActiveValue(filter.field) === opt.value">
                  {{ opt.label }}
                </option>
              }
            </select>
          }
          <!-- Text search -->
          @case ('text') {
            <input
              type="text"
              [placeholder]="filter.label"
              class="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              [value]="getActiveValue(filter.field) ?? ''"
              (input)="filterChange.emit({ field: filter.field, value: $any($event.target).value })"
            />
          }
        }
      }

      @if (activeFilters.length > 0) {
        <button
          class="text-xs text-gray-500 hover:text-gray-700 underline"
          (click)="filterClear.emit('all')"
        >
          Clear all
        </button>
      }
    </div>
  `,
})
export class FilterBarComponent {
  @Input() filters: FilterDefinition[] = [];
  @Input() activeFilters: ActiveFilter[] = [];
  @Output() filterChange = new EventEmitter<ActiveFilter>();
  @Output() filterClear = new EventEmitter<string>();


  getActiveValue(field: string): string | number | null {
    return this.activeFilters.find((f) => f.field === field)?.value ?? null;
  }

  onSelectChange(field: string, value: string): void {
    this.filterChange.emit({ field, value: value || null });
  }
}
