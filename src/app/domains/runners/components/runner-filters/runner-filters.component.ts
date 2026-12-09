import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgFor } from '@angular/common';
import { FilterOption } from '../../../../shared/models/filter.model';
import { RunnerListFilter, RunnerStatusFilter } from '../../models/runner.model';

const STATUSES: RunnerStatusFilter[] = ['online', 'offline', 'stale', 'never_contacted'];

@Component({
  selector: 'app-runner-filters',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor],
  templateUrl: './runner-filters.component.html',
})
export class RunnerFiltersComponent {
  @Input() teams: FilterOption[] = [];
  @Input() filter: RunnerListFilter = {};
  @Output() filterChange = new EventEmitter<RunnerListFilter>();

  readonly statuses = STATUSES;

  label(status: string): string {
    const t = status.replace(/_/g, ' ');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  onTeam(value: string): void {
    this.emit({ team_id: value === '' ? undefined : Number(value) });
  }

  onTag(value: string): void {
    this.emit({ tag: value.trim() === '' ? undefined : value.trim() });
  }

  onStatus(value: string): void {
    this.emit({ status: value === '' ? undefined : (value as RunnerStatusFilter) });
  }

  onOnline(checked: boolean): void {
    this.emit({ online: checked ? true : undefined });
  }

  private emit(patch: Partial<RunnerListFilter>): void {
    const next: RunnerListFilter = { ...this.filter, ...patch };
    for (const k of Object.keys(next) as (keyof RunnerListFilter)[]) {
      if (next[k] === undefined) delete next[k];
    }
    this.filterChange.emit(next);
  }
}
