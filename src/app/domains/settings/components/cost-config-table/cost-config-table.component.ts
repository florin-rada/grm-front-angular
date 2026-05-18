import { NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import {
  FormRecord,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { CostConfig } from '../../models/settings.model';

@Component({
  selector: 'app-cost-config-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, NgFor, ReactiveFormsModule, ButtonComponent],
  templateUrl: './cost-config-table.component.html',
})
export class CostConfigTableComponent implements OnChanges {
  @Input() configs: CostConfig[] | null = null;
  @Input() loading = false;
  @Output() configUpdated = new EventEmitter<CostConfig>();

  form: FormRecord;

  constructor(private readonly fb: NonNullableFormBuilder) {
    this.form = this.fb.record({});
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['configs'] && this.configs) {
      for (const config of this.configs) {
        if (!this.form.contains(config.runnerId)) {
          this.form.addControl(
            config.runnerId,
            this.fb.control(config.ratePerHour, [Validators.required, Validators.min(0)]),
          );
        } else {
          this.form.get(config.runnerId)?.setValue(config.ratePerHour, { emitEvent: false });
        }
      }
    }
  }

  getControl(runnerId: string) {
    return this.form.get(runnerId) as ReturnType<NonNullableFormBuilder['control']>;
  }

  trackById = (_: number, c: CostConfig) => c.runnerId;

  onSave(config: CostConfig): void {
    const control = this.form.get(config.runnerId);
    if (!control || control.invalid) return;
    this.configUpdated.emit({ ...config, ratePerHour: control.value as number });
  }
}
