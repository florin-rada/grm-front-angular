import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_PATHS } from '../../../../core/config/app-paths';

@Component({
  selector: 'app-unpriced-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, RouterLink],
  template: `
    <div
      *ngIf="count > 0"
      role="status"
      class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
    >
      {{ message }}
      <a
        [routerLink]="settingsPath"
        [queryParams]="{ tab: 'cost-models' }"
        class="ml-2 font-medium underline hover:text-amber-900"
      >
        Add a cost model
      </a>
    </div>
  `,
})
export class UnpricedBannerComponent {
  @Input() count = 0;

  readonly settingsPath = APP_PATHS.settings;

  get message(): string {
    return this.count === 1
      ? '1 job has no cost model and is not counted.'
      : `${this.count} jobs have no cost model and are not counted.`;
  }
}
