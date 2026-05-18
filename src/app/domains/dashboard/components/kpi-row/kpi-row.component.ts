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
  templateUrl: './kpi-row.component.html',
})
export class KpiRowComponent {
  @Input() kpis: KpiSummary | null = null;
  @Input() loading = false;
}
