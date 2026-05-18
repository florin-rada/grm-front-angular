import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { ButtonComponent } from '../buttons/button.component';

@Component({
  selector: 'app-error-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  template: `
    <div class="flex flex-col items-center justify-center py-16 text-center">
      <span class="text-4xl mb-3">⚠️</span>
      <p class="text-sm text-red-600 mb-4">{{ message }}</p>
      <app-button variant="secondary" size="sm" (click)="retry.emit()">
        Retry
      </app-button>
    </div>
  `,
})
export class ErrorStateComponent {
  @Input() message = 'Something went wrong';
  @Output() retry = new EventEmitter<void>();
}
