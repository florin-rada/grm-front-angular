import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-inline-error',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, RouterLink],
  template: `
    <div
      *ngIf="message"
      role="alert"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ message }}
      <a
        *ngIf="linkLabel && linkTo"
        [routerLink]="linkTo"
        class="ml-2 font-medium underline hover:text-red-900"
      >
        {{ linkLabel }}
      </a>
    </div>
  `,
})
export class InlineErrorComponent {
  @Input() message: string | null = null;
  @Input() linkLabel?: string;
  @Input() linkTo?: string;
}
