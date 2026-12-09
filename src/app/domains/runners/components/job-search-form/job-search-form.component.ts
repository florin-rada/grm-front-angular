import { NgFor } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { JOB_STATUSES, JobStatus } from '../../../../core/api/api.types';
import { JobSearch } from '../../models/runner.model';

function dateValue(d: Date | undefined): string {
  return d ? d.toISOString().slice(0, 10) : '';
}

@Component({
  selector: 'app-job-search-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor, FormsModule],
  templateUrl: './job-search-form.component.html',
})
export class JobSearchFormComponent {
  @Input() set search(s: JobSearch) {
    this.name = s.name ?? '';
    this.stage = s.stage ?? '';
    this.branch = s.branch ?? '';
    this.statuses = s.statuses ?? [];
    this.from = dateValue(s.created_from);
    this.to = dateValue(s.created_to);
    this.order = s.order;
  }
  @Output() searchChange = new EventEmitter<JobSearch>();

  readonly allStatuses = JOB_STATUSES;
  name = '';
  stage = '';
  branch = '';
  statuses: JobStatus[] = [];
  from = '';
  to = '';
  order: 'asc' | 'desc' = 'desc';

  submit(): void {
    const q: JobSearch = { order: this.order };
    if (this.name.trim()) q.name = this.name.trim();
    if (this.stage.trim()) q.stage = this.stage.trim();
    if (this.branch.trim()) q.branch = this.branch.trim();
    if (this.statuses.length > 0) q.statuses = [...this.statuses];
    if (this.from) q.created_from = new Date(`${this.from}T00:00:00Z`);
    if (this.to) q.created_to = new Date(`${this.to}T23:59:59Z`);
    this.searchChange.emit(q);
  }

  reset(): void {
    this.search = { order: 'desc' };
    this.submit();
  }
}
