import {
  Directive,
  Input,
  OnInit,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

@Directive({ selector: '[appHasPermission]', standalone: true })
export class HasPermissionDirective implements OnInit {
  @Input('appHasPermission') permission = '';

  constructor(
    private readonly templateRef: TemplateRef<unknown>,
    private readonly vcr: ViewContainerRef,
    private readonly authService: AuthService,
  ) {}

  ngOnInit(): void {
    if (this.authService.hasRole(this.permission)) {
      this.vcr.createEmbeddedView(this.templateRef);
    } else {
      this.vcr.clear();
    }
  }
}
