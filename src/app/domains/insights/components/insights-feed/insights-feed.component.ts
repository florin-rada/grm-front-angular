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
  template: `
    <div>
      <app-page-spinner *ngIf="loading"></app-page-spinner>

      <app-empty-state
        *ngIf="!loading && (!insights || insights.length === 0)"
        message="No insights at this time"
        icon="💡"
      ></app-empty-state>

      <div
        *ngIf="!loading && insights && insights.length > 0"
        class="flex flex-col gap-3"
      >
        <app-insight-card
          *ngFor="let insight of insights; trackBy: trackById"
          [insight]="insight"
          (dismissed)="dismissed.emit($event)"
          (actionTaken)="actionTaken.emit($event)"
        ></app-insight-card>
      </div>
    </div>
  `,
})
export class InsightsFeedComponent {
  @Input() insights: Insight[] | null = null;
  @Input() loading = false;
  @Output() dismissed = new EventEmitter<string>();
  @Output() actionTaken = new EventEmitter<string>();

  trackById = (_: number, insight: Insight) => insight.id;
}
