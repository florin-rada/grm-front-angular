import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ALERT_RULE_TYPES, AlertRuleType } from '../../../../core/api/api.types';
import { FilterOption } from '../../../../shared/models/filter.model';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { InlineErrorComponent } from '../../../../shared/ui/states/inline-error.component';
import { ALERT_RULE_TYPE_LABELS, AlertRuleForm } from '../../models/settings.model';
import { SettingsValidationService } from '../../services/settings-validation.service';

@Component({
  selector: 'app-alert-rule-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonComponent, InlineErrorComponent],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4" novalidate>
      <app-inline-error [message]="error"></app-inline-error>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label for="ar-type" class="block text-sm font-medium text-gray-700 mb-1">Type</label>
          <select id="ar-type" formControlName="type" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
            @for (t of types; track t) {
              <option [value]="t">{{ typeLabel(t) }}</option>
            }
          </select>
        </div>
        <div>
          <label for="ar-team" class="block text-sm font-medium text-gray-700 mb-1">Team</label>
          <select
            id="ar-team"
            [value]="teamValue"
            (change)="onTeam($any($event.target).value)"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">All my teams</option>
            @for (t of teams; track t.value) {
              <option [value]="t.value">{{ t.label }}</option>
            }
          </select>
        </div>
        <div>
          <label for="ar-threshold" class="block text-sm font-medium text-gray-700 mb-1">
            {{ thresholdLabel() }}
          </label>
          <input
            id="ar-threshold"
            type="text"
            inputmode="decimal"
            formControlName="threshold"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          @if (thresholdError(); as e) {
            <p class="mt-1 text-xs text-red-600">{{ e }}</p>
          }
        </div>
      </div>
      <div class="flex items-center justify-between">
        <label class="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" formControlName="enabled" /> Enabled
        </label>
        <app-button type="submit" [loading]="busy">Add alert rule</app-button>
      </div>
      <p class="text-xs text-gray-500">You get one digest email per evaluation run.</p>
    </form>
  `,
})
export class AlertRuleFormComponent {
  private readonly validation = inject(SettingsValidationService);

  @Input() teams: FilterOption[] = [];
  @Input() busy = false;
  @Input() error: string | null = null;
  @Output() submitted = new EventEmitter<AlertRuleForm>();

  readonly types = ALERT_RULE_TYPES;
  private readonly attempted = signal(false);

  readonly form = new FormGroup({
    type: new FormControl<AlertRuleType>('cost_spike', { nonNullable: true }),
    team_id: new FormControl<number | null>(null),
    threshold: new FormControl('', { nonNullable: true }),
    enabled: new FormControl(true, { nonNullable: true }),
  });
  private readonly type = toSignal(this.form.controls.type.valueChanges, {
    initialValue: this.form.controls.type.value,
  });
  private readonly threshold = toSignal(this.form.controls.threshold.valueChanges, { initialValue: '' });

  get teamValue(): number | '' {
    return this.form.controls.team_id.value ?? '';
  }

  typeLabel(t: AlertRuleType): string {
    return ALERT_RULE_TYPE_LABELS[t];
  }

  thresholdLabel(): string {
    return this.validation.thresholdLabel(this.type());
  }

  thresholdError(): string | null {
    return this.attempted() ? this.validation.decimalError(this.threshold(), false) : null;
  }

  onTeam(raw: string): void {
    this.form.controls.team_id.setValue(raw === '' ? null : Number(raw));
  }

  submit(): void {
    this.attempted.set(true);
    const v = this.form.getRawValue();
    if (this.validation.decimalError(v.threshold, false)) return;
    this.submitted.emit({ type: v.type, team_id: v.team_id, threshold: v.threshold.trim(), enabled: v.enabled });
    this.form.patchValue({ threshold: '' });
    this.attempted.set(false);
  }
}
