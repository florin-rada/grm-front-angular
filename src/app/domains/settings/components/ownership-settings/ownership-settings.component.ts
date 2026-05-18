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
  template: `
    <div class="space-y-4">
      <!-- Existing rules -->
      <p *ngIf="!rules || rules.length === 0" class="text-sm text-gray-400">No ownership rules defined</p>

      <div
        *ngFor="let rule of rules; trackBy: trackById"
        class="bg-white border border-gray-200 rounded-lg p-4 flex items-center justify-between gap-4"
      >
        <div class="flex-1 grid grid-cols-3 gap-3">
          <div>
            <label class="text-xs text-gray-500">Pattern</label>
            <p class="text-sm font-mono text-gray-800">{{ rule.pattern }}</p>
          </div>
          <div>
            <label class="text-xs text-gray-500">Team</label>
            <p class="text-sm text-gray-800">{{ rule.team }}</p>
          </div>
          <div>
            <label class="text-xs text-gray-500">Project</label>
            <p class="text-sm text-gray-600">{{ rule.project ?? '—' }}</p>
          </div>
        </div>
        <div class="flex gap-2">
          <app-button variant="secondary" size="sm" (click)="onEdit(rule)">Edit</app-button>
          <app-button variant="danger" size="sm" (click)="ruleDeleted.emit(rule.id)">Delete</app-button>
        </div>
      </div>

      <!-- Add new rule form -->
      <div class="bg-gray-50 border border-dashed border-gray-300 rounded-lg p-4">
        <h4 class="text-sm font-medium text-gray-700 mb-3">Add New Rule</h4>
        <form [formGroup]="addForm" (ngSubmit)="onAdd()" class="flex flex-wrap gap-3 items-end">
          <div class="flex flex-col gap-1">
            <label class="text-xs text-gray-500">Pattern</label>
            <input
              type="text"
              formControlName="pattern"
              placeholder="e.g. team/*"
              class="border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-xs text-gray-500">Team</label>
            <input
              type="text"
              formControlName="team"
              placeholder="team-name"
              class="border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-xs text-gray-500">Project (optional)</label>
            <input
              type="text"
              formControlName="project"
              placeholder="project-name"
              class="border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <app-button type="submit" variant="primary" size="sm" [disabled]="addForm.invalid">
            Add Rule
          </app-button>
        </form>
      </div>
    </div>
  `,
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
