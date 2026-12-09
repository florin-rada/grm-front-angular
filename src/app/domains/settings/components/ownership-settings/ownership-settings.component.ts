import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { Member, RunnerTeamRef, RunnerView } from '../../../../core/api/api.types';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';
import { RunnerStateService } from '../../../runners/services/runner-state.service';

export interface SyncUserChange {
  runnerId: number;
  userId: number;
}

@Component({
  selector: 'app-ownership-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, TableCellDirective],
  template: `
    <p class="mb-3 text-sm text-gray-600">
      The sync user is the team member whose GitLab access is used to sync a runner's jobs.
    </p>
    <app-data-table
      caption="Runner ownership"
      idField="id"
      emptyMessage="No runners yet."
      [columns]="columns"
      [data]="runners"
      [loading]="loading"
      [rowClickable]="false"
    >
      <ng-template appTableCell="name" let-row>{{ name(row) }}</ng-template>
      <ng-template appTableCell="teams" let-row>
        @for (t of teamsOf(row); track t.id) {
          <span class="mr-2 inline-flex items-center gap-1">
            {{ t.name }}
            <span class="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600">{{
              t.is_shared ? 'shared' : 'exclusive'
            }}</span>
          </span>
        }
      </ng-template>
      <ng-template appTableCell="sync_user" let-row>
        @if (canEdit(row)) {
          <select
            class="border border-gray-300 rounded px-2 py-1 text-sm"
            [attr.aria-label]="'Sync user for ' + name(row)"
            (click)="$event.stopPropagation()"
            (change)="onChange(row, $any($event.target).value)"
          >
            @if (row.sync_user_id === null || row.sync_user_id === undefined) {
              <option value="" selected>Not set</option>
            }
            @if (row.sync_user_id !== null && row.sync_user_id !== undefined && !hasCandidate(row)) {
              <option [value]="row.sync_user_id" selected>User #{{ row.sync_user_id }}</option>
            }
            @for (m of candidatesOf(row); track m.user_id) {
              <option [value]="m.user_id" [selected]="m.user_id === row.sync_user_id">{{ memberLabel(m) }}</option>
            }
          </select>
        } @else {
          {{ syncUserText(row) }}
        }
      </ng-template>
    </app-data-table>
  `,
})
export class OwnershipSettingsComponent {
  private readonly state = inject(RunnerStateService);

  @Input() runners: RunnerView[] = [];
  @Input() loading = false;
  /** Sync candidates by runner id. */
  @Input() candidates: Record<number, Member[]> = {};
  @Input() canEdit: (r: RunnerView) => boolean = () => false;
  @Output() syncUserChange = new EventEmitter<SyncUserChange>();

  readonly columns: TableColumn<RunnerView>[] = [
    { field: 'name', header: 'Runner' },
    { field: 'teams', header: 'Teams' },
    { field: 'sync_user', header: 'Sync user' },
  ];

  name(r: RunnerView): string {
    return this.state.displayName(r);
  }

  teamsOf(r: RunnerView): RunnerTeamRef[] {
    return r.teams ?? [];
  }

  candidatesOf(r: RunnerView): Member[] {
    return r.id === undefined ? [] : (this.candidates[r.id] ?? []);
  }

  hasCandidate(r: RunnerView): boolean {
    return this.candidatesOf(r).some((c) => c.user_id === r.sync_user_id);
  }

  memberLabel(m: Member): string {
    return m.full_name || m.username || m.email || `User #${m.user_id}`;
  }

  syncUserText(r: RunnerView): string {
    if (r.sync_user_id == null) return 'Not set';
    const m = this.candidatesOf(r).find((c) => c.user_id === r.sync_user_id);
    return m ? this.memberLabel(m) : `User #${r.sync_user_id}`;
  }

  onChange(r: RunnerView, raw: string): void {
    if (r.id !== undefined && raw !== '') this.syncUserChange.emit({ runnerId: r.id, userId: Number(raw) });
  }
}
