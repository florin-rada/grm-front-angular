import {
  Directive,
  Input,
  OnInit,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import { SessionStore } from '../../core/services/session.store';

// TEMPORARY (Task 5 rewrites this): any permission requires an admin user.
@Directive({ selector: '[appHasPermission]', standalone: true })
export class HasPermissionDirective implements OnInit {
  @Input('appHasPermission') permission = '';

  constructor(
    private readonly templateRef: TemplateRef<unknown>,
    private readonly vcr: ViewContainerRef,
    private readonly session: SessionStore,
  ) {}

  ngOnInit(): void {
    if (this.session.user()?.is_admin === true) {
      this.vcr.createEmbeddedView(this.templateRef);
    } else {
      this.vcr.clear();
    }
  }
}
