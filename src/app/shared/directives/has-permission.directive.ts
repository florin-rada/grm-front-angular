import { Directive, EmbeddedViewRef, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { RunnerView } from '../../core/api/api.types';
import { PermissionService } from '../../core/services/permission.service';

export type PermissionCheck =
  | { kind: 'team-admin'; teamId: number }
  | { kind: 'team-owner'; teamId: number }
  | { kind: 'runner-admin'; runner: Pick<RunnerView, 'teams'> }
  | { kind: 'any-team-admin' }
  | { kind: 'system-admin' };

@Directive({ selector: '[appHasPermission]', standalone: true })
export class HasPermissionDirective {
  readonly appHasPermission = input.required<PermissionCheck>();

  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly vcr = inject(ViewContainerRef);
  private readonly permissions = inject(PermissionService);
  private view: EmbeddedViewRef<unknown> | null = null;

  constructor() {
    effect(() => {
      const allowed = this.evaluate(this.appHasPermission());
      if (allowed && !this.view) {
        this.view = this.vcr.createEmbeddedView(this.templateRef);
      } else if (!allowed && this.view) {
        this.vcr.clear();
        this.view = null;
      }
    });
  }

  private evaluate(check: PermissionCheck): boolean {
    switch (check.kind) {
      case 'team-admin':
        return this.permissions.canAdminTeam(check.teamId);
      case 'team-owner':
        return this.permissions.isTeamOwner(check.teamId);
      case 'runner-admin':
        return this.permissions.canAdminRunner(check.runner);
      case 'any-team-admin':
        return this.permissions.isAdminOfAnyTeam();
      case 'system-admin':
        return this.permissions.isSystemAdmin();
    }
  }
}
