import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { KpiCardComponent } from '../../../../shared/ui/cards/kpi-card.component';
import { CostFormatPipe } from '../../../../shared/pipes/cost-format.pipe';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { KpiSummary } from '../../models/dashboard.model';

@Component({
  selector: 'app-kpi-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, KpiCardComponent, CostFormatPipe, DurationPipe],
  template: `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <app-kpi-card
        title="Total Runners"
        [value]="kpis?.totalRunners ?? null"
        [loading]="loading"
      ></app-kpi-card>
      <app-kpi-card
        title="Active Runners"
        [value]="kpis?.activeRunners ?? null"
        [loading]="loading"
      ></app-kpi-card>
      <app-kpi-card
        title="Cost MTD"
        [value]="kpis?.totalCostMtd | costFormat"
        [loading]="loading"
      ></app-kpi-card>
      <app-kpi-card
        title="Avg Job Duration"
        [value]="kpis?.avgJobDurationSeconds | duration"
        [loading]="loading"
      ></app-kpi-card>
    </div>
  `,
})
export class KpiRowComponent {
  @Input() kpis: KpiSummary | null = null;
  @Input() loading = false;
}
