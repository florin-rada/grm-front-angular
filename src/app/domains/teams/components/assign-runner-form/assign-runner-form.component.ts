import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FilterOption } from '../../../../shared/models/filter.model';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { InlineErrorComponent } from '../../../../shared/ui/states/inline-error.component';

export interface AssignRunnerEvent {
  runnerId: number;
  isShared: boolean;
}

@Component({
  selector: 'app-assign-runner-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor, NgIf, ReactiveFormsModule, ButtonComponent, InlineErrorComponent],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-3" novalidate>
      <div class="flex flex-wrap items-end gap-3">
        <div class="flex-1 min-w-48">
          <label for="assign-runner" class="block text-sm font-medium text-gray-700 mb-1">Runner</label>
          <select
            id="assign-runner"
            formControlName="runnerId"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            <option [ngValue]="null" disabled>Select a runner</option>
            <option *ngFor="let o of options; trackBy: trackOption" [ngValue]="o.value">{{ o.label }}</option>
          </select>
        </div>
        <label class="flex items-center gap-2 text-sm text-gray-700 pb-2">
          <input type="checkbox" formControlName="isShared" />
          Shared with other teams
        </label>
        <app-button type="submit" [loading]="busy" [disabled]="options.length === 0">Assign runner</app-button>
      </div>
      <p *ngIf="options.length === 0" class="text-xs text-gray-500">No runners available to assign.</p>
      <app-inline-error [message]="error"></app-inline-error>
    </form>
  `,
})
export class AssignRunnerFormComponent {
  @Input() options: FilterOption[] = [];
  @Input() busy = false;
  @Input() error: string | null = null;
  @Output() assigned = new EventEmitter<AssignRunnerEvent>();

  readonly form = new FormGroup({
    runnerId: new FormControl<number | null>(null, Validators.required),
    isShared: new FormControl(false, { nonNullable: true }),
  });

  trackOption = (_: number, o: FilterOption) => o.value;

  reset(): void {
    this.form.reset({ runnerId: null, isShared: false });
  }

  submit(): void {
    const { runnerId, isShared } = this.form.getRawValue();
    if (runnerId === null) return;
    this.assigned.emit({ runnerId: Number(runnerId), isShared });
  }
}
