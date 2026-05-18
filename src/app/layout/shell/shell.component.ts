import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopbarComponent } from '../topbar/topbar.component';
import { PageContainerComponent } from '../page-container/page-container.component';
import { NotificationToastComponent } from '../topbar/notification-toast.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    SidebarComponent,
    TopbarComponent,
    PageContainerComponent,
    NotificationToastComponent,
  ],
  template: `
    <div class="flex h-screen overflow-hidden bg-gray-50">
      <app-sidebar (collapsedChange)="sidebarCollapsed = $event"></app-sidebar>

      <div class="flex flex-col flex-1 overflow-hidden min-w-0">
        <app-topbar></app-topbar>
        <main class="flex-1 overflow-y-auto">
          <router-outlet></router-outlet>
        </main>
      </div>

      <app-notification-toast></app-notification-toast>
    </div>
  `,
})
export class ShellComponent {
  sidebarCollapsed = false;
}
