import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { KpiCardComponent } from '../../../../shared/ui/cards/kpi-card.component';
import { CostFormatPipe } from '../../../../shared/pipes/cost-format.pipe';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { ReportSummary } from '../../models/report.model';

@Component({
  selector: 'app-reports-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, KpiCardComponent, CostFormatPipe, DurationPipe],
  templateUrl: './reports-summary.component.html',
})
export class ReportsSummaryComponent {
  @Input() summary: ReportSummary | null = null;
  @Input() loading = false;
}
