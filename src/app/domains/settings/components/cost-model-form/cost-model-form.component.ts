import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CostModel, CostModelType } from '../../../../core/api/api.types';
import { FilterOption } from '../../../../shared/models/filter.model';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { InlineErrorComponent } from '../../../../shared/ui/states/inline-error.component';
import { COST_MODEL_TYPE_LABELS, CostModelForm } from '../../models/settings.model';
import { SettingsValidationService } from '../../services/settings-validation.service';

type ScopeField = 'team_id' | 'runner_id' | 'tag';

@Component({
  selector: 'app-cost-model-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonComponent, InlineErrorComponent],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4" novalidate>
      <app-inline-error [message]="error"></app-inline-error>

      @if (editing) {
        <p class="text-sm text-gray-700">
          <span class="font-medium">Scope:</span> {{ scopeLabel }}
          <span class="text-gray-500">(the scope cannot be changed)</span>
        </p>
      } @else {
        <div>
          <label for="cm-type" class="block text-sm font-medium text-gray-700 mb-1">Type</label>
          <select id="cm-type" formControlName="type" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
            @for (t of types; track t) {
              <option [value]="t">{{ typeLabel(t) }}</option>
            }
          </select>
        </div>
        @if (type() !== 'global') {
          <div>
            <label for="cm-team" class="block text-sm font-medium text-gray-700 mb-1">Team</label>
            <select
              id="cm-team"
              [value]="teamValue"
              (change)="onTeam($any($event.target).value)"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Select a team</option>
              @for (t of teams; track t.value) {
                <option [value]="t.value" [selected]="t.value === teamValue">{{ t.label }}</option>
              }
            </select>
            @if (fieldError('team_id'); as e) {
              <p class="mt-1 text-xs text-red-600">{{ e }}</p>
            }
          </div>
        }
        @if (type() === 'per_runner') {
          <div>
            <label for="cm-runner" class="block text-sm font-medium text-gray-700 mb-1">Runner</label>
            <select
              id="cm-runner"
              formControlName="runner_id"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Select a runner</option>
              @for (r of runners; track r.value) {
                <option [value]="r.value">{{ r.label }}</option>
              }
            </select>
            @if (fieldError('runner_id'); as e) {
              <p class="mt-1 text-xs text-red-600">{{ e }}</p>
            }
          </div>
        }
        @if (type() === 'per_tag') {
          <div>
            <label for="cm-tag" class="block text-sm font-medium text-gray-700 mb-1">Tag</label>
            <input
              id="cm-tag"
              type="text"
              formControlName="tag"
              maxlength="255"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            @if (fieldError('tag'); as e) {
              <p class="mt-1 text-xs text-red-600">{{ e }}</p>
            }
          </div>
        }
      }

      <div class="grid grid-cols-2 gap-4">
        <div>
          <label for="cm-rate" class="block text-sm font-medium text-gray-700 mb-1">Rate per minute</label>
          <input
            id="cm-rate"
            type="text"
            inputmode="decimal"
            formControlName="rate"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          @if (fieldError('rate'); as e) {
            <p class="mt-1 text-xs text-red-600">{{ e }}</p>
          }
        </div>
        <div>
          <label for="cm-currency" class="block text-sm font-medium text-gray-700 mb-1">Currency</label>
          <input
            id="cm-currency"
            type="text"
            formControlName="currency"
            maxlength="3"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          @if (fieldError('currency'); as e) {
            <p class="mt-1 text-xs text-red-600">{{ e }}</p>
          }
        </div>
      </div>

      <div class="flex justify-end gap-2">
        <app-button variant="secondary" [disabled]="busy" (click)="cancelled.emit()">Cancel</app-button>
        <app-button type="submit" [loading]="busy">{{ editing ? 'Save changes' : 'Create cost model' }}</app-button>
      </div>
    </form>
  `,
})
export class CostModelFormComponent {
  private readonly validation = inject(SettingsValidationService);

  @Input() set types(v: CostModelType[]) {
    this._types = v;
    if (!this.editing && !v.includes(this.form.controls.type.value)) this.form.controls.type.setValue(v[0]);
  }
  get types(): CostModelType[] {
    return this._types;
  }
  @Input() teams: FilterOption[] = [];
  @Input() runners: FilterOption[] = [];
  @Input() busy = false;
  @Input() error: string | null = null;
  @Input() scopeLabel = '';
  @Input() set editing(m: CostModel | null) {
    this._editing = m;
    if (m) this.form.patchValue({ rate: m.rate ?? '', currency: m.currency ?? 'EUR' });
  }
  get editing(): CostModel | null {
    return this._editing;
  }
  @Output() submitted = new EventEmitter<CostModelForm>();
  @Output() cancelled = new EventEmitter<void>();
  /** Fired when the team changes so the parent can load that team's runners. */
  @Output() teamChange = new EventEmitter<number | null>();

  private _types: CostModelType[] = ['per_team', 'per_runner', 'per_tag'];
  private _editing: CostModel | null = null;
  private readonly attempted = signal(false);

  readonly form = new FormGroup({
    type: new FormControl<CostModelType>('per_team', { nonNullable: true }),
    team_id: new FormControl<number | null>(null),
    runner_id: new FormControl<string>('', { nonNullable: true }),
    tag: new FormControl('', { nonNullable: true }),
    rate: new FormControl('', { nonNullable: true }),
    currency: new FormControl('EUR', { nonNullable: true }),
  });
  readonly type = toSignal(this.form.controls.type.valueChanges, { initialValue: this.form.controls.type.value });

  get teamValue(): number | '' {
    return this.form.controls.team_id.value ?? '';
  }

  typeLabel(t: CostModelType): string {
    return COST_MODEL_TYPE_LABELS[t];
  }

  onTeam(raw: string): void {
    const id = raw === '' ? null : Number(raw);
    this.form.patchValue({ team_id: id, runner_id: '' });
    this.teamChange.emit(id);
  }

  fieldError(field: ScopeField | 'rate' | 'currency'): string | null {
    if (!this.attempted()) return null;
    const v = this.value();
    if (field === 'rate') return this.validation.decimalError(v.rate ?? '', true);
    if (field === 'currency') return this.validation.currencyError(v.currency ?? '');
    return this.validation.costModelScopeErrors(v)[field] ?? null;
  }

  submit(): void {
    this.attempted.set(true);
    const v = this.value();
    const scopeErrors = this._editing ? {} : this.validation.costModelScopeErrors(v);
    if (
      this.validation.decimalError(v.rate ?? '', true) ||
      this.validation.currencyError(v.currency ?? '') ||
      Object.keys(scopeErrors).length > 0
    ) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.emit(v);
  }

  private value(): CostModelForm {
    const raw = this.form.getRawValue();
    return {
      type: raw.type,
      team_id: raw.team_id,
      runner_id: raw.runner_id === '' ? null : Number(raw.runner_id),
      tag: raw.tag.trim(),
      rate: raw.rate.trim(),
      currency: raw.currency,
    };
  }
}
