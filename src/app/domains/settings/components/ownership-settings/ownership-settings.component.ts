import { NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { OwnershipRule } from '../../models/settings.model';

interface AddRuleForm {
  pattern: FormControl<string>;
  team: FormControl<string>;
  project: FormControl<string>;
}

@Component({
  selector: 'app-ownership-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor, NgIf, ReactiveFormsModule, ButtonComponent],
  templateUrl: './ownership-settings.component.html',
})
export class OwnershipSettingsComponent {
  @Input() rules: OwnershipRule[] | null = null;
  @Output() ruleUpdated = new EventEmitter<OwnershipRule>();
  @Output() ruleDeleted = new EventEmitter<string>();
  @Output() ruleAdded = new EventEmitter<Omit<OwnershipRule, 'id'>>();

  addForm: FormGroup<AddRuleForm>;

  constructor(private readonly fb: NonNullableFormBuilder) {
    this.addForm = this.fb.group<AddRuleForm>({
      pattern: this.fb.control('', [Validators.required]),
      team: this.fb.control('', [Validators.required]),
      project: this.fb.control(''),
    });
  }

  trackById = (_: number, r: OwnershipRule) => r.id;

  onAdd(): void {
    if (this.addForm.invalid) return;
    const { pattern, team, project } = this.addForm.getRawValue();
    this.ruleAdded.emit({ pattern, team, project: project || undefined });
    this.addForm.reset();
  }

  onEdit(rule: OwnershipRule): void {
    // In a more complex scenario we'd open an inline editor;
    // here we re-emit the rule as-is to signal intent (page can open modal)
    this.ruleUpdated.emit(rule);
  }
}
