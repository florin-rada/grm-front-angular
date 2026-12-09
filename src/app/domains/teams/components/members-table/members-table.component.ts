import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
} from '@angular/core';
import { Member, TeamRole } from '../../../../core/api/api.types';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { TableCellDirective } from '../../../../shared/ui/tables/table-cell.directive';
import { TeamRulesService } from '../../services/team-rules.service';

export interface RoleChange {
  member: Member;
  role: TeamRole;
}

type MemberRow = Member & { id: number };

@Component({
  selector: 'app-members-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, TableCellDirective],
  template: `
    <app-data-table
      caption="Team members"
      idField="id"
      emptyMessage="No members."
      [rowClickable]="false"
      [columns]="columns"
      [data]="rows"
      [loading]="loading"
    >
      <ng-template appTableCell="role" let-row>
        @if (rolesFor(row); as roles) {
          @if (roles.length > 0) {
            <select
              class="border border-gray-300 rounded px-2 py-1 text-sm"
              [attr.aria-label]="'Role of ' + (row.email || row.username)"
              [disabled]="busyUserId === row.user_id"
              (click)="$event.stopPropagation()"
              (change)="onRole(row, $any($event.target).value)"
            >
              @for (r of roles; track r) {
                <option [value]="r" [selected]="r === row.role">{{ r }}</option>
              }
            </select>
          } @else {
            {{ row.role }}
          }
        }
      </ng-template>
      <ng-template appTableCell="actions" let-row>
        @if (canRemove(row)) {
          <button
            type="button"
            class="text-sm text-red-600 hover:underline disabled:opacity-50"
            [disabled]="busyUserId === row.user_id"
            (click)="$event.stopPropagation(); removed.emit(row)"
          >
            {{ row.user_id === callerUserId ? 'Leave' : 'Remove' }}
          </button>
        }
      </ng-template>
    </app-data-table>
  `,
})
export class MembersTableComponent {
  private readonly rules = inject(TeamRulesService);

  @Input() set members(v: Member[]) {
    this.rows = v.map((m) => ({ ...m, id: m.user_id as number }));
  }
  @Input() callerRole: TeamRole = 'member';
  @Input() callerUserId: number | null = null;
  @Input() loading = false;
  @Input() busyUserId: number | null = null;
  @Output() roleChanged = new EventEmitter<RoleChange>();
  @Output() removed = new EventEmitter<Member>();

  rows: MemberRow[] = [];

  readonly columns: TableColumn<MemberRow>[] = [
    { field: 'name', header: 'Name', cell: (m) => m.full_name || m.username || '' },
    { field: 'email', header: 'Email' },
    { field: 'role', header: 'Role' },
    { field: 'actions', header: '', width: '8rem' },
  ];

  rolesFor(m: Member): TeamRole[] {
    return this.rules.assignableRoles(this.callerRole, m);
  }

  canRemove(m: Member): boolean {
    return (
      this.callerUserId !== null &&
      this.rules.canRemoveMember(this.callerRole, this.callerUserId, m)
    );
  }

  onRole(member: Member, role: string): void {
    if (role !== member.role) this.roleChanged.emit({ member, role: role as TeamRole });
  }
}
