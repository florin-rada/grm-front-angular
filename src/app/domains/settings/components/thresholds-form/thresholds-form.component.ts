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
  templateUrl: './thresholds-form.component.html',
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
