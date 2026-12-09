import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RunnerUpdate, RunnerView } from '../../../../core/api/api.types';
import { ButtonComponent } from '../../../../shared/ui/buttons/button.component';
import { RunnerEditForm } from '../../models/runner.model';
import { RunnerStateService } from '../../services/runner-state.service';

@Component({
  selector: 'app-runner-edit-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonComponent],
  templateUrl: './runner-edit-form.component.html',
})
export class RunnerEditFormComponent {
  private readonly state = inject(RunnerStateService);
  private original: RunnerView = {};

  @Input({ required: true }) set runner(r: RunnerView) {
    const sameRunner = this.original.id !== undefined && this.original.id === r.id;
    this.original = r;
    if (sameRunner) return; // keep unsaved edits when the same runner is refreshed
    this.form.reset({
      description: r.description ?? '',
      tags: (r.tags ?? []).join(', '),
      run_untagged: r.run_untagged ?? false,
      locked: r.locked ?? false,
      maximum_timeout: r.maximum_timeout ?? null,
      sync_active: r.sync_active ?? false,
    });
  }
  @Input() saving = false;
  @Input() disabled = false;
  @Output() save = new EventEmitter<RunnerUpdate>();

  readonly form = new FormGroup({
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(1000)],
    }),
    tags: new FormControl('', { nonNullable: true }),
    run_untagged: new FormControl(false, { nonNullable: true }),
    locked: new FormControl(false, { nonNullable: true }),
    maximum_timeout: new FormControl<number | null>(null, [
      Validators.min(0),
      Validators.pattern(/^\d+$/),
    ]),
    sync_active: new FormControl(false, { nonNullable: true }),
  });

  get tagsError(): string | null {
    return this.state.parseTags(this.form.controls.tags.value).error;
  }

  get canSubmit(): boolean {
    return (
      !this.disabled &&
      !this.saving &&
      this.form.valid &&
      this.tagsError === null &&
      this.patch() !== null
    );
  }

  submit(): void {
    const patch = this.patch();
    if (!this.canSubmit || patch === null) return;
    this.save.emit(patch);
  }

  /** The changed fields, or null when nothing changed. */
  private patch(): RunnerUpdate | null {
    const v = this.form.getRawValue();
    const edit: RunnerEditForm = {
      description: v.description,
      tags: this.state.parseTags(v.tags).tags,
      run_untagged: v.run_untagged,
      locked: v.locked,
      maximum_timeout:
        v.maximum_timeout === null || (v.maximum_timeout as unknown) === ''
          ? null
          : Number(v.maximum_timeout),
      sync_active: v.sync_active,
    };
    const patch = this.state.diff(this.original, edit);
    return Object.keys(patch).length > 0 ? patch : null;
  }
}
