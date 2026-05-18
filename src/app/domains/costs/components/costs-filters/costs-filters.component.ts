import { NgClass, NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { FilterBarComponent } from '../../../../shared/ui/filters/filter-bar.component';
import { CostFilter } from '../../models/cost.model';

type DatePreset = 'last7d' | 'last30d' | 'last90d';

@Component({
  selector: 'app-costs-filters',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FilterBarComponent, NgFor, NgClass, NgIf],
  template: `
    <div class="flex flex-wrap gap-3 items-center bg-white border border-gray-200 rounded-xl p-4">
      <!-- Date range presets -->
      <div class="flex items-center gap-1">
        <button
          *ngFor="let preset of datePresets; trackBy: trackByPreset"
          type="button"
          [ngClass]="[
            'px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors',
            activePreset === preset.value
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
          ]"
          (click)="onPresetClick(preset.value)"
        >
          {{ preset.label }}
        </button>
      </div>

      <!-- Team filter -->
      <select
        class="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        [value]="selectedTeam"
        (change)="onTeamChange($any($event.target).value)"
      >
        <option value="">All Teams</option>
        <option *ngFor="let team of teams; trackBy: trackByTeam" [value]="team">
          {{ team }}
        </option>
      </select>

      <!-- Group by -->
      <select
        class="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        [value]="selectedGroupBy"
        (change)="onGroupByChange($any($event.target).value)"
      >
        <option value="team">Group by Team</option>
        <option value="project">Group by Project</option>
        <option value="runner">Group by Runner</option>
      </select>
    </div>
  `,
})
export class CostsFiltersComponent {
  @Input() teams: string[] = [];
  @Output() filterChange = new EventEmitter<CostFilter>();

  activePreset: DatePreset = 'last30d';
  selectedTeam = '';
  selectedGroupBy: 'team' | 'project' | 'runner' = 'team';

  readonly datePresets: { label: string; value: DatePreset }[] = [
    { label: 'Last 7 days', value: 'last7d' },
    { label: 'Last 30 days', value: 'last30d' },
    { label: 'Last 90 days', value: 'last90d' },
  ];

  trackByPreset = (_: number, p: { value: DatePreset }) => p.value;
  trackByTeam = (_: number, t: string) => t;

  onPresetClick(preset: DatePreset): void {
    this.activePreset = preset;
    this.emitFilter();
  }

  onTeamChange(team: string): void {
    this.selectedTeam = team;
    this.emitFilter();
  }

  onGroupByChange(groupBy: 'team' | 'project' | 'runner'): void {
    this.selectedGroupBy = groupBy;
    this.emitFilter();
  }

  private emitFilter(): void {
    const to = new Date();
    const from = new Date();
    const daysMap: Record<DatePreset, number> = { last7d: 7, last30d: 30, last90d: 90 };
    from.setDate(to.getDate() - daysMap[this.activePreset]);

    this.filterChange.emit({
      dateRange: { from, to },
      team: this.selectedTeam || undefined,
      groupBy: this.selectedGroupBy,
    });
  }
}
