import { NgClass, NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, NgFor, NgIf, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent {
  @Output() collapsedChange = new EventEmitter<boolean>();

  collapsed = false;

  readonly navItems: NavItem[] = [
    { label: 'Dashboard', route: '/dashboard', icon: '▣' },
    { label: 'Runners', route: '/runners', icon: '⚙' },
    { label: 'Costs', route: '/costs', icon: '💰' },
    { label: 'Insights', route: '/insights', icon: '💡' },
    { label: 'Reports', route: '/reports', icon: '📊' },
    { label: 'Settings', route: '/settings', icon: '⚙️' },
    { label: 'Teams', route: '/teams', icon: '👥' },
  ];

  trackByRoute = (_: number, item: NavItem) => item.route;

  toggleCollapsed(): void {
    this.collapsed = !this.collapsed;
    this.collapsedChange.emit(this.collapsed);
  }
}
