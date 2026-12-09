import { Directive, Input, TemplateRef, inject } from '@angular/core';

/** Marks a template as the custom cell renderer for a column: `<ng-template appTableCell="status" let-row>`. */
@Directive({ selector: 'ng-template[appTableCell]', standalone: true })
export class TableCellDirective {
  @Input('appTableCell') field = '';
  readonly template = inject<TemplateRef<{ $implicit: unknown }>>(TemplateRef);
}
