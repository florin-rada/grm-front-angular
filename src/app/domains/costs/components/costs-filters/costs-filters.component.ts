import { NgFor } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { Bucket, CostGroupBy } from '../../../../core/api/api.types';
import { FilterOption } from '../../../../shared/models/filter.model';
import { TimePreset } from '../../../../shared/models/report-filter.model';
import { TimeWindowFilterComponent } from '../../../../shared/ui/filters/time-window-filter.component';

@Component({
  selector: 'app-costs-filters',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor, TimeWindowFilterComponent],
  templateUrl: './costs-filters.component.html',
})
export class CostsFiltersComponent {
  @Input() from!: Date;
  @Input() to!: Date;
  @Input() bucket: Bucket = 'day';
  @Input() groupBy: CostGroupBy = 'team';
  @Input() teamId: number | null = null;
  @Input() teams: FilterOption[] = [];
  @Input() error: string | null = null;

  @Output() preset = new EventEmitter<TimePreset>();
  @Output() rangeChange = new EventEmitter<{ from: Date; to: Date }>();
  @Output() bucketChange = new EventEmitter<Bucket>();
  @Output() groupByChange = new EventEmitter<CostGroupBy>();
  @Output() teamChange = new EventEmitter<number | null>();

  readonly groupings: { value: CostGroupBy; label: string }[] = [
    { value: 'team', label: 'Team' },
    { value: 'project', label: 'Project' },
    { value: 'runner', label: 'Runner' },
    { value: 'tag', label: 'Tag' },
    { value: 'none', label: 'None' },
  ];

  trackByValue = (_: number, o: { value: string | number }) => o.value;

  onTeam(value: string): void {
    this.teamChange.emit(value === '' ? null : Number(value));
  }
}
