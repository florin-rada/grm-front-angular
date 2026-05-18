import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ButtonComponent } from '../buttons/button.component';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  template: `
    <div class="flex flex-col items-center justify-center py-16 text-center text-gray-400">
      <span class="text-4xl mb-3">{{ icon ?? '📭' }}</span>
      <p class="text-sm">{{ message }}</p>
    </div>
  `,
})
export class EmptyStateComponent {
  @Input() message = 'No data found';
  @Input() icon: string | null = null;
}
