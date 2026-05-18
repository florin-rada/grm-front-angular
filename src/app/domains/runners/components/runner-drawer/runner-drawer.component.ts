import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DrawerComponent } from '../../../../shared/ui/drawers/drawer.component';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { RunnerSummaryComponent } from '../runner-summary/runner-summary.component';
import { Runner } from '../../models/runner.model';
import { Insight } from '../../../insights/models/insight.model';

@Component({
  selector: 'app-runner-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, DrawerComponent, RunnerSummaryComponent, ButtonComponent, ReactiveFormsModule],
  template: `
    <app-drawer
      [title]="runner?.name ?? 'Runner details'"
      [open]="open"
      (closed)="closed.emit()"
    >
      <div class="space-y-4">
        <app-runner-summary
          [runner]="runner"
          [insights]="insights"
          [loading]="insightsLoading"
        ></app-runner-summary>

        <div *ngIf="runner" class="border-t border-gray-100 pt-4 space-y-3">
          <!-- Pause / Unpause -->
          <div>
            <app-button
              *ngIf="runner.status !== 'paused'"
              variant="secondary"
              (clicked)="pause.emit(runner.id)"
            >
              Pause Runner
            </app-button>
            <app-button
              *ngIf="runner.status === 'paused'"
              variant="primary"
              (clicked)="unpause.emit(runner.id)"
            >
              Unpause Runner
            </app-button>
          </div>

          <!-- Tags edit -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Tags (comma-separated)</label>
            <textarea
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows="2"
              [formControl]="tagsControl"
            ></textarea>
            <div class="mt-2">
              <app-button variant="primary" (clicked)="onSaveTags()">Save Tags</app-button>
            </div>
          </div>
        </div>
      </div>
    </app-drawer>
  `,
})
export class RunnerDrawerComponent implements OnChanges {
  @Input() runner: Runner | null = null;
  @Input() open = false;
  @Input() insights: Insight[] | null = null;
  @Input() insightsLoading = false;
  @Output() closed = new EventEmitter<void>();
  @Output() pause = new EventEmitter<string>();
  @Output() unpause = new EventEmitter<string>();
  @Output() tagsUpdated = new EventEmitter<{ id: string; tags: string[] }>();

  readonly tagsControl = new FormControl<string>('', { nonNullable: true });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['runner'] && this.runner) {
      this.tagsControl.setValue(this.runner.tags.join(', '));
    }
  }

  onSaveTags(): void {
    if (!this.runner) return;
    const tags = this.tagsControl.value
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);
    this.tagsUpdated.emit({ id: this.runner.id, tags });
  }
}
