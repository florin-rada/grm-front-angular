import { NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { Insight } from '../../models/insight.model';
import { InsightCardComponent } from '../insight-card/insight-card.component';
import { PageSpinnerComponent } from '../../../../shared/ui/loaders/page-spinner.component';
import { EmptyStateComponent } from '../../../../shared/ui/states/empty-state.component';

@Component({
  selector: 'app-insights-feed',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor, NgIf, InsightCardComponent, PageSpinnerComponent, EmptyStateComponent],
  templateUrl: './insights-feed.component.html',
})
export class InsightsFeedComponent {
  @Input() insights: Insight[] | null = null;
  @Input() loading = false;
  @Output() dismissed = new EventEmitter<string>();
  @Output() actionTaken = new EventEmitter<string>();

  trackById = (_: number, insight: Insight) => insight.id;
}
