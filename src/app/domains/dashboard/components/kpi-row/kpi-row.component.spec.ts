import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { KpiRowComponent } from './kpi-row.component';

describe('KpiRowComponent', () => {
  it('adds a screen-reader text cue for toned KPIs', () => {
    const f = TestBed.createComponent(KpiRowComponent);
    f.componentRef.setInput('kpis', [
      { label: 'Failure rate', value: '40%', tone: 'bad' },
      { label: 'Jobs', value: '10', tone: 'good' },
      { label: 'Runners', value: '3' },
    ]);
    f.detectChanges();
    const cues = Array.from((f.nativeElement as HTMLElement).querySelectorAll('.sr-only')).map((e) => e.textContent?.trim());
    expect(cues).toEqual(['Status: needs attention', 'Status: good']);
  });
});
