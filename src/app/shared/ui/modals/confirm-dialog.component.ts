import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { ButtonComponent } from '../buttons/button.component';
import { ModalComponent } from './modal.component';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModalComponent, ButtonComponent],
  template: `
    <app-modal [open]="open" [title]="title" (closed)="onCancel()">
      <p class="text-sm text-gray-700">{{ message }}</p>
      <ng-container modal-footer>
        <app-button variant="secondary" [disabled]="busy" (click)="onCancel()">Cancel</app-button>
        <app-button
          [variant]="danger ? 'danger' : 'primary'"
          [loading]="busy"
          (click)="onConfirm()"
        >
          {{ confirmLabel }}
        </app-button>
      </ng-container>
    </app-modal>
  `,
})
export class ConfirmDialogComponent implements OnChanges {
  @Input() open = false;
  @Input() title = '';
  @Input() message = '';
  @Input() confirmLabel = 'Confirm';
  @Input() danger = true;
  @Input() busy = false;
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  private fired = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['busy']) this.fired = false;
  }

  /** Ignores confirms while busy and collapses a double click into one emit. */
  onConfirm(): void {
    if (this.busy || this.fired) return;
    this.fired = true;
    this.confirmed.emit();
  }

  onCancel(): void {
    if (!this.busy) this.cancelled.emit();
  }
}
