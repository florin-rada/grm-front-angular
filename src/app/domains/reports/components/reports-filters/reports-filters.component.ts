import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { Bucket, JOB_STATUSES, JobStatus } from '../../../../core/api/api.types';
import { FilterOption } from '../../../../shared/models/filter.model';
import { ReportFilter, TimePreset } from '../../../../shared/models/report-filter.model';
import { TimeWindowFilterComponent } from '../../../../shared/ui/filters/time-window-filter.component';
import { ReportScopeKind } from '../../models/report.model';

@Component({
  selector: 'app-reports-filters',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TimeWindowFilterComponent],
  templateUrl: './reports-filters.component.html',
})
export class ReportsFiltersComponent {
  @Input() filter!: ReportFilter;
  @Input() error: string | null = null;
  @Input() scopeKind: ReportScopeKind = 'all';
  @Input() scopeId: number | null = null;
  @Input() teams: FilterOption[] = [];
  @Input() runners: FilterOption[] = [];
  @Input() tags: FilterOption[] = [];
  /** Results of the project search for the scope select. */
  @Input() projects: FilterOption[] = [];

  @Output() preset = new EventEmitter<TimePreset>();
  @Output() rangeChange = new EventEmitter<{ from: Date; to: Date }>();
  @Output() bucketChange = new EventEmitter<Bucket>();
  @Output() scopeKindChange = new EventEmitter<ReportScopeKind>();
  @Output() scopeIdChange = new EventEmitter<number | null>();
  @Output() projectSearch = new EventEmitter<string>();
  @Output() filterChange = new EventEmitter<Partial<ReportFilter>>();

  readonly scopes: { value: ReportScopeKind; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'team', label: 'Team' },
    { value: 'runner', label: 'Runner' },
    { value: 'project', label: 'Project' },
  ];
  readonly statuses: readonly JobStatus[] = JOB_STATUSES;

  get entityOptions(): FilterOption[] {
    switch (this.scopeKind) {
      case 'team':
        return this.teams;
      case 'runner':
        return this.runners;
      case 'project':
        return this.projects;
      default:
        return [];
    }
  }

  trackByValue = (_: number, o: { value: string | number }) => o.value;
  trackByStatus = (_: number, s: string) => s;

  onScopeKind(value: string): void {
    this.scopeKindChange.emit(value as ReportScopeKind);
  }

  onScopeId(value: string): void {
    this.scopeIdChange.emit(value === '' ? null : Number(value));
  }

  onTeam(value: string): void {
    this.filterChange.emit({ team_ids: value === '' ? [] : [Number(value)] });
  }

  onRunner(value: string): void {
    this.filterChange.emit({ runner_ids: value === '' ? [] : [Number(value)] });
  }

  onTag(value: string): void {
    this.filterChange.emit({ tags: value === '' ? [] : [value] });
  }

  onBranch(value: string): void {
    this.filterChange.emit({ branches: value.trim() === '' ? [] : [value.trim()] });
  }

  onName(value: string): void {
    this.filterChange.emit({ names: value.trim() === '' ? [] : [value.trim()] });
  }

  isChecked(s: JobStatus): boolean {
    return this.filter.statuses.includes(s);
  }

  onStatus(s: JobStatus, checked: boolean): void {
    const rest = this.filter.statuses.filter((x) => x !== s);
    this.filterChange.emit({ statuses: checked ? [...rest, s] : rest });
  }
}
