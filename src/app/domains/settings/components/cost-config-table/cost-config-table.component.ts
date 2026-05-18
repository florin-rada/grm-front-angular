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
  template: `
    <div class="overflow-x-auto rounded-lg border border-gray-200">
      <table class="w-full text-sm text-left">
        <thead class="bg-gray-50 text-gray-600 uppercase text-xs">
          <tr>
            <th class="px-4 py-3 font-medium">Runner</th>
            <th class="px-4 py-3 font-medium">Rate / Hour</th>
            <th class="px-4 py-3 font-medium">Currency</th>
            <th class="px-4 py-3 font-medium">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 bg-white">
          <tr *ngIf="loading">
            <td colspan="4" class="px-4 py-6 text-center text-gray-400 text-sm">Loading…</td>
          </tr>
          <tr *ngIf="!loading && (!configs || configs.length === 0)">
            <td colspan="4" class="px-4 py-6 text-center text-gray-400 text-sm">No configurations found</td>
          </tr>
          <tr
            *ngFor="let config of configs; trackBy: trackById"
            class="hover:bg-gray-50"
          >
            <td class="px-4 py-3 font-medium text-gray-800">{{ config.runnerName }}</td>
            <td class="px-4 py-3">
              <input
                type="number"
                step="0.01"
                min="0"
                class="border border-gray-300 rounded px-2 py-1 w-24 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                [formControl]="getControl(config.runnerId)"
              />
            </td>
            <td class="px-4 py-3 text-gray-600">{{ config.currency }}</td>
            <td class="px-4 py-3">
              <app-button
                variant="primary"
                size="sm"
                (click)="onSave(config)"
              >
                Save
              </app-button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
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
