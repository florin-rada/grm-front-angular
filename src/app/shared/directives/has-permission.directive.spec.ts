import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { HasPermissionDirective, PermissionCheck } from './has-permission.directive';
import { TeamMembershipService } from '../../core/services/team-membership.service';

@Component({
  standalone: true,
  imports: [HasPermissionDirective],
  template: `<span *appHasPermission="check()" id="x">secret</span>`,
})
class HostComponent {
  check = signal<PermissionCheck>({ kind: 'team-admin', teamId: 2 });
}

function setup(teams: ReturnType<typeof signal<unknown[]>>) {
  TestBed.configureTestingModule({ providers: [{ provide: TeamMembershipService, useValue: { teams } }] });
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  return fixture;
}

describe('HasPermissionDirective', () => {
  const teams = () => signal<unknown[]>([{ team: { id: 1 }, role: 'member' }, { team: { id: 2 }, role: 'admin' }]);

  it('renders for an admin team', () => {
    const f = setup(teams());
    expect(f.nativeElement.querySelector('#x')).not.toBeNull();
  });

  it('does not render for a member-only team and reacts to input change', () => {
    const f = setup(teams());
    f.componentInstance.check.set({ kind: 'team-admin', teamId: 1 });
    f.detectChanges();
    expect(f.nativeElement.querySelector('#x')).toBeNull();
    f.componentInstance.check.set({ kind: 'team-admin', teamId: 2 });
    f.detectChanges();
    expect(f.nativeElement.querySelector('#x')).not.toBeNull();
  });

  it('appears after membership changes from [] to admin', () => {
    const t = signal<unknown[]>([]);
    const f = setup(t);
    expect(f.nativeElement.querySelector('#x')).toBeNull();
    t.set([{ team: { id: 2 }, role: 'admin' }]);
    f.detectChanges();
    expect(f.nativeElement.querySelector('#x')).not.toBeNull();
  });
});
