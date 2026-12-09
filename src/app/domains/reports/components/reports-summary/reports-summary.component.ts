import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { KpiCardComponent } from '../../../../shared/ui/cards/kpi-card.component';
import { ReportSummary } from '../../models/report.model';

@Component({
  selector: 'app-reports-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KpiCardComponent, DurationPipe],
  templateUrl: './reports-summary.component.html',
})
export class ReportsSummaryComponent {
  @Input() summary: ReportSummary | null = null;
  @Input() loading = false;
}
