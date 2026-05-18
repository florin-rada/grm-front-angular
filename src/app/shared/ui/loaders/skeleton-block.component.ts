import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-skeleton-block',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="animate-pulse bg-gray-200"
      [class.rounded-full]="rounded"
      [class.rounded]="!rounded"
      [style.width]="width"
      [style.height]="height"
    ></div>
  `,
})
export class SkeletonBlockComponent {
  @Input() width = '100%';
  @Input() height = '1rem';
  @Input() rounded = false;
}
