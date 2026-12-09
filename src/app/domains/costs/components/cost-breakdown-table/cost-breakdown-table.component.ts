import { NgClass, NgFor, NgIf, TitleCasePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { MoneyPipe } from '../../../../shared/pipes/money.pipe';
import { DataTableComponent, TableColumn } from '../../../../shared/ui/tables/data-table.component';
import { AggregateCost, CostBreakdown } from '../../models/cost.model';

interface BreakdownRow {
  name: string;
  cost: string;
  delta: string;
  deltaDirection: 'up' | 'down' | 'flat';
}

@Component({
  selector: 'app-cost-breakdown-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTableComponent, NgIf, NgFor, MoneyPipe, NgClass, TitleCasePipe],
  templateUrl: './cost-breakdown-table.component.html',
})
export class CostBreakdownTableComponent {
  @Input() breakdown: CostBreakdown | null = null;
  @Input() groupBy: 'team' | 'project' | 'runner' = 'team';
  @Input() loading = false;

  readonly skeletonRows = Array(4).fill(0);

  get activeRows(): AggregateCost[] {
    if (!this.breakdown) return [];
    const map: Record<string, AggregateCost[]> = {
      team: this.breakdown.byTeam,
      project: this.breakdown.byProject,
      runner: this.breakdown.byRunner,
    };
    return map[this.groupBy] ?? [];
  }

  trackByName = (_: number, item: AggregateCost) => item.name;
  trackByIndex = (i: number) => i;
}
