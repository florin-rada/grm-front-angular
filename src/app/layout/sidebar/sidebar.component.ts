import { NgClass, NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { APP_PATHS } from '../../core/config/app-paths';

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

  readonly collapsed = signal(
    typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 767px)').matches,
  );

  readonly navItems: NavItem[] = [
    { label: 'Dashboard', route: APP_PATHS.dashboard, icon: '▣' },
    { label: 'Runners', route: APP_PATHS.runners, icon: '⚙' },
    { label: 'Costs', route: APP_PATHS.costs, icon: '💰' },
    { label: 'Insights', route: APP_PATHS.insights, icon: '💡' },
    { label: 'Reports', route: APP_PATHS.reports, icon: '📊' },
    { label: 'Settings', route: APP_PATHS.settings, icon: '🔧' },
    { label: 'Teams', route: APP_PATHS.teams, icon: '👥' },
  ];

  trackByRoute = (_: number, item: NavItem) => item.route;

  toggleCollapsed(): void {
    this.collapsed.update((c) => !c);
    this.collapsedChange.emit(this.collapsed());
  }
}
