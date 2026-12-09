import { NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';
import { StatusBadgeComponent } from '../../../../shared/ui/badges/status-badge.component';
import { InsightsFeedComponent } from '../../../insights/components/insights-feed/insights-feed.component';
import { MoneyPipe } from '../../../../shared/pipes/money.pipe';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import { Runner } from '../../models/runner.model';
import { Insight } from '../../../insights/models/insight.model';

@Component({
  selector: 'app-runner-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, NgFor, StatusBadgeComponent, InsightsFeedComponent, MoneyPipe, RelativeTimePipe],
  templateUrl: './runner-summary.component.html',
})
export class RunnerSummaryComponent {
  @Input() runner: Runner | null = null;
  @Input() insights: Insight[] | null = null;
  @Input() loading = false;

  trackByTag = (_: number, tag: string) => tag;
}
