import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { PipelineDetail } from '../../../../core/api/api.types';
import { AsyncData } from '../../../../shared/models/loading-state.model';
import { DurationPipe } from '../../../../shared/pipes/duration.pipe';
import { StatusBadgeComponent } from '../../../../shared/ui/badges/status-badge.component';
import { DrawerComponent } from '../../../../shared/ui/drawers/drawer.component';

@Component({
  selector: 'app-pipeline-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, NgFor, DrawerComponent, StatusBadgeComponent, DurationPipe],
  templateUrl: './pipeline-drawer.component.html',
})
export class PipelineDrawerComponent {
  @Input() open = false;
  @Input() detail: AsyncData<PipelineDetail> | null = null;
  @Output() closed = new EventEmitter<void>();

  get title(): string {
    const p = this.detail?.data?.pipeline;
    return p ? `Pipeline #${p.iid ?? p.gitlab_pipeline_id ?? p.id}` : 'Pipeline';
  }
}
