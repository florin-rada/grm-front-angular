import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { RunnerView } from '../../../../core/api/api.types';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import { StatusBadgeComponent } from '../../../../shared/ui/badges/status-badge.component';
import { RunnerStateService } from '../../services/runner-state.service';

@Component({
  selector: 'app-runner-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, NgFor, StatusBadgeComponent, RelativeTimePipe],
  templateUrl: './runner-summary.component.html',
})
export class RunnerSummaryComponent {
  readonly state = inject(RunnerStateService);

  @Input({ required: true }) runner!: RunnerView;
}
