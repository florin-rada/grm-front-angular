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
  FormArray,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { CostThreshold } from '../../models/settings.model';

@Component({
  selector: 'app-thresholds-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor, NgIf, ReactiveFormsModule, ButtonComponent],
  template: `
    <div class="space-y-4">
      <p *ngIf="!thresholds || thresholds.length === 0" class="text-sm text-gray-400">No thresholds configured</p>

      <div
        *ngFor="let group of formGroups; let i = index; trackBy: trackByIndex"
        class="bg-white border border-gray-200 rounded-lg p-4"
      >
        <div class="flex items-center justify-between mb-3">
          <span class="text-sm font-medium text-gray-700">
            {{ thresholds?.[i]?.metric ?? '' }}
            <span class="ml-1 text-xs text-gray-400">({{ thresholds?.[i]?.unit ?? '' }})</span>
          </span>
        </div>
        <div class="flex gap-4 items-end">
          <div class="flex flex-col gap-1">
            <label class="text-xs text-gray-500">Warn at</label>
            <input
              type="number"
              class="border border-gray-300 rounded px-2 py-1 w-24 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
              [formControl]="$any(group.get('warnAt'))"
            />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-xs text-gray-500">Critical at</label>
            <input
              type="number"
              class="border border-gray-300 rounded px-2 py-1 w-24 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
              [formControl]="$any(group.get('criticalAt'))"
            />
          </div>
          <app-button variant="primary" size="sm" (click)="onSave(i)">Save</app-button>
        </div>
      </div>
    </div>
  `,
})
export class ThresholdsFormComponent implements OnChanges {
  @Input() thresholds: CostThreshold[] | null = null;
  @Output() thresholdSaved = new EventEmitter<CostThreshold>();

  formArray: FormArray<FormGroup>;

  constructor(private readonly fb: NonNullableFormBuilder) {
    this.formArray = this.fb.array<FormGroup>([]);
  }

  get formGroups(): FormGroup[] {
    return this.formArray.controls as FormGroup[];
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['thresholds'] && this.thresholds) {
      while (this.formArray.length) this.formArray.removeAt(0);
      for (const t of this.thresholds) {
        this.formArray.push(
          this.fb.group({
            warnAt: this.fb.control(t.warnAt, [Validators.required, Validators.min(0)]),
            criticalAt: this.fb.control(t.criticalAt, [Validators.required, Validators.min(0)]),
          }),
        );
      }
    }
  }

  trackByIndex = (i: number) => i;

  onSave(index: number): void {
    const threshold = this.thresholds?.[index];
    const group = this.formGroups[index];
    if (!threshold || !group || group.invalid) return;
    this.thresholdSaved.emit({
      ...threshold,
      warnAt: group.get('warnAt')!.value as number,
      criticalAt: group.get('criticalAt')!.value as number,
    });
  }
}
