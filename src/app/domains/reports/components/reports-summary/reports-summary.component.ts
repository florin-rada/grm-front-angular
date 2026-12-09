import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { KpiCardComponent } from '../../../../shared/ui/cards/kpi-card.component';
import { MoneyPipe } from '../../../../shared/pipes/money.pipe';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { ReportSummary } from '../../models/report.model';

@Component({
  selector: 'app-reports-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, KpiCardComponent, MoneyPipe, DurationPipe],
  templateUrl: './reports-summary.component.html',
})
export class ReportsSummaryComponent {
  @Input() summary: ReportSummary | null = null;
  @Input() loading = false;
}
