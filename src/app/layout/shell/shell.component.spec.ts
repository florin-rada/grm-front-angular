import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterOutlet } from '@angular/router';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { of } from 'rxjs';

import { ShellComponent } from './shell.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopbarComponent } from '../topbar/topbar.component';
import { PageContainerComponent } from '../page-container/page-container.component';
import { NotificationToastComponent } from '../topbar/notification-toast.component';
import { AuthService } from '../../core/services/auth.service';

// Minimal stub components to replace the real ones
@Component({ selector: 'app-sidebar', standalone: true, template: '' })
class StubSidebarComponent {}

@Component({ selector: 'app-topbar', standalone: true, template: '' })
class StubTopbarComponent {}

@Component({ selector: 'app-page-container', standalone: true, template: '<ng-content />' })
class StubPageContainerComponent {}

@Component({ selector: 'app-notification-toast', standalone: true, template: '' })
class StubNotificationToastComponent {}

describe('ShellComponent', () => {
  let fixture: ComponentFixture<ShellComponent>;
  let component: ShellComponent;

  beforeEach(() => {
    const mockAuthService = {
      ensureSession: vi.fn().mockReturnValue(of(true)),
      logout: vi.fn().mockReturnValue(of(void 0)),
    };

    TestBed.configureTestingModule({
      imports: [ShellComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
      ],
    });

    // Override each child standalone component with a stub so we don't rely on their internals
    TestBed.overrideComponent(ShellComponent, {
      set: {
        imports: [RouterOutlet, StubSidebarComponent, StubTopbarComponent, StubPageContainerComponent, StubNotificationToastComponent],
      },
    });

    fixture = TestBed.createComponent(ShellComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders the shell component (smoke test)', () => {
    expect(component).toBeTruthy();
  });

  it('sidebarCollapsed starts as false', () => {
    expect(component.sidebarCollapsed).toBe(false);
  });
});
