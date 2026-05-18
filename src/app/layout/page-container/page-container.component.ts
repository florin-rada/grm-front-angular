import { NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
} from '@angular/core';

@Component({
  selector: 'app-page-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf],
  template: `
    <div class="max-w-screen-2xl mx-auto px-6 py-6">
      <h1
        *ngIf="pageTitle"
        class="text-xl font-semibold text-gray-900 mb-6"
      >
        {{ pageTitle }}
      </h1>
      <ng-content></ng-content>
    </div>
  `,
})
export class PageContainerComponent {
  @Input() pageTitle: string | null = null;
}
