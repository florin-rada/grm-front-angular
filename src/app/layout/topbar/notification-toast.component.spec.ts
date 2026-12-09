import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { NotificationToastComponent } from './notification-toast.component';
import { NotificationService } from '../../core/services/notification.service';

describe('NotificationToastComponent', () => {
  let notify: NotificationService;

  function create() {
    const fixture = TestBed.createComponent(NotificationToastComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ imports: [NotificationToastComponent], providers: [provideRouter([])] });
    notify = TestBed.inject(NotificationService);
  });
  afterEach(() => vi.useRealTimers());

  it('error toasts use role=alert and info toasts role=status', () => {
    const f = create();
    notify.error('bad');
    notify.info('fyi');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('bad');
    expect(el.querySelector('[role="status"]')?.textContent).toContain('fyi');
  });

  it('renders the action link', () => {
    const f = create();
    notify.error('need pat', undefined, { label: 'Open settings', link: '/settings?tab=gitlab' });
    f.detectChanges();
    const a = (f.nativeElement as HTMLElement).querySelector('a')!;
    expect(a.textContent).toContain('Open settings');
    expect(a.getAttribute('href')).toBe('/settings?tab=gitlab');
  });

  it('removes a toast after its duration', () => {
    const f = create();
    notify.info('bye');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).toContain('bye');
    vi.advanceTimersByTime(4000);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).not.toContain('bye');
  });
});
