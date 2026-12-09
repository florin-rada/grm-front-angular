import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_PATHS } from '../../../../core/config/app-paths';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import { StatusBadgeComponent } from '../../../../shared/ui/badges/status-badge.component';
import { InsightView } from '../../models/insight-view.model';

@Component({
  selector: 'app-insight-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, RouterLink, StatusBadgeComponent, RelativeTimePipe],
  templateUrl: './insight-card.component.html',
})
export class InsightCardComponent {
  @Input({ required: true }) item!: InsightView;
  @Input() canResolve = false;
  @Input() resolving = false;
  @Output() resolve = new EventEmitter<number>();

  get runnerLink(): string | null {
    const id = this.item.insight.runner_id;
    return id === undefined ? null : APP_PATHS.runner(id);
  }

  onResolve(): void {
    const id = this.item.insight.id;
    if (id !== undefined) this.resolve.emit(id);
  }
}
