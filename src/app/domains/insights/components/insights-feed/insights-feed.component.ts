import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { InsightView } from '../../models/insight-view.model';
import { InsightCardComponent } from '../insight-card/insight-card.component';
import { PageSpinnerComponent } from '../../../../shared/ui/loaders/page-spinner.component';
import { EmptyStateComponent } from '../../../../shared/ui/states/empty-state.component';

@Component({
  selector: 'app-insights-feed',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InsightCardComponent, PageSpinnerComponent, EmptyStateComponent],
  templateUrl: './insights-feed.component.html',
})
export class InsightsFeedComponent {
  @Input() insights: InsightView[] | null = null;
  @Input() loading = false;
  @Input() canResolve = false;
  @Input() resolvingId: number | null = null;
  @Input() emptyMessage = 'No insights at this time';
  @Output() resolve = new EventEmitter<number>();

}
