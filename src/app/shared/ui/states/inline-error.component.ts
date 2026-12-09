import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-inline-error',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @if (message) {
      <div
        role="alert"
        class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
      >
        {{ message }}
        @if (linkLabel && linkTo) {
          <a
            [routerLink]="linkPath"
            [queryParams]="linkQuery"
            class="ml-2 font-medium underline hover:text-red-900"
          >
            {{ linkLabel }}
          </a>
        }
      </div>
    }
  `,
})
export class InlineErrorComponent {
  @Input() message: string | null = null;
  @Input() linkLabel?: string;
  @Input() linkTo?: string;

  /** `linkTo` may carry a query string (e.g. `/settings?tab=gitlab`); routerLink needs it split off. */
  get linkPath(): string {
    return (this.linkTo ?? '').split('?')[0];
  }

  get linkQuery(): Record<string, string> | null {
    const q = (this.linkTo ?? '').split('?')[1];
    return q ? Object.fromEntries(new URLSearchParams(q)) : null;
  }
}
