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
  templateUrl: './costs-filters.component.html',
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
