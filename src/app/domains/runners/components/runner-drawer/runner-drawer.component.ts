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
  templateUrl: './runner-drawer.component.html',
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
