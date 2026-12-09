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

  it('seven identical errors produce one toast', () => {
    const f = create();
    for (let i = 0; i < 7; i++) notify.error('Network down');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelectorAll('[role="alert"]').length).toBe(1);
    vi.advanceTimersByTime(3001);
    notify.error('Network down');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelectorAll('[role="alert"]').length).toBe(2);
  });

  it('hover pauses auto-dismiss and leaving resumes it', () => {
    const f = create();
    notify.info('stay');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const toast = el.querySelector('[role="status"]') as HTMLElement;
    toast.dispatchEvent(new Event('mouseenter'));
    vi.advanceTimersByTime(20000);
    f.detectChanges();
    expect(el.textContent).toContain('stay');
    toast.dispatchEvent(new Event('mouseleave'));
    vi.advanceTimersByTime(4000);
    f.detectChanges();
    expect(el.textContent).not.toContain('stay');
  });

  it('action toasts last longer than plain ones', () => {
    const f = create();
    notify.error('pat', undefined, { label: 'Go', link: '/settings' });
    f.detectChanges();
    vi.advanceTimersByTime(5000);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).toContain('pat');
    vi.advanceTimersByTime(5001);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).not.toContain('pat');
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
