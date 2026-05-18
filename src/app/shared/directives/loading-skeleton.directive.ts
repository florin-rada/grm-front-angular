import {
  Directive,
  Input,
  OnChanges,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';

@Directive({ selector: '[appLoadingSkeleton]', standalone: true })
export class LoadingSkeletonDirective implements OnChanges {
  @Input('appLoadingSkeleton') isLoading = false;

  constructor(
    private readonly templateRef: TemplateRef<unknown>,
    private readonly vcr: ViewContainerRef,
  ) {}

  ngOnChanges(): void {
    this.vcr.clear();
    if (this.isLoading) {
      const el = document.createElement('div');
      el.className = 'animate-pulse bg-gray-200 rounded h-4 w-full';
      this.vcr.element.nativeElement.parentNode?.insertBefore(
        el,
        this.vcr.element.nativeElement,
      );
    } else {
      this.vcr.createEmbeddedView(this.templateRef);
    }
  }
}
