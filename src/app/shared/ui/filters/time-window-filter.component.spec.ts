import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { TimeWindowFilterComponent } from './time-window-filter.component';

describe('TimeWindowFilterComponent', () => {
  function setup(error: string | null = null) {
    const fixture = TestBed.createComponent(TimeWindowFilterComponent);
    const c = fixture.componentInstance;
    c.from = new Date('2026-11-09T12:00:00Z');
    c.to = new Date('2026-12-09T12:00:00Z');
    c.bucket = 'day';
    c.error = error;
    fixture.detectChanges();
    return fixture;
  }

  it('emits the clicked preset', () => {
    const fixture = setup();
    let got: string | null = null;
    fixture.componentInstance.preset.subscribe((p) => (got = p));
    const btn = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === '7d',
    ) as HTMLButtonElement;
    btn.click();
    expect(got).toBe('7d');
  });

  it('renders the error inside role=alert', () => {
    const el = setup('Start must be before end.').nativeElement as HTMLElement;
    expect(el.querySelector('[role=alert]')?.textContent).toContain('Start must be before end.');
  });
});
